"""
Testy regresyjne dla architektury A2 (workflow-driven, 6 modułów Danaco).

Pokrycie:
- DanacoIndex (persystencja vault)
- DanacoBrief (twarde wymuszenia 5 pól + enumeraty)
- DanacoCompas (walidacja COVERAGE)
- DanacoRatio (subsumpcja, bramka źródłowa, PVP, rekomendacja)
- DanacoDraft (komparycja, petitum, uzasadnienie, hedging)
- DanacoAudit (Gate 0-4, lista kontrolna)
- LexNavigator (wyszukiwanie w bazach LEX)
- workflow.py (router etapów)
- E2E pipeline na sprawie testowej
"""
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path

SILNIK = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SILNIK))
sys.path.insert(0, str(SILNIK / 'skrypty'))


class TestDanacoIndex(unittest.TestCase):
    """DanacoIndex — persystencja vault."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()
        from danaco_index.index import DanacoIndex
        self.idx = DanacoIndex(self.tmpdir, "II K 9999/26", regeneruj_artefakty=False)

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_init_tworzy_strukture(self):
        self.idx.init()
        self.assertTrue(self.idx.danaco_path.exists())
        self.assertTrue(self.idx.vault_path.exists())

    def test_save_i_load_komponentu(self):
        self.idx.init()
        self.idx.save('naglowek_sprawy', {'sygnatura': 'II K 9999/26', 'rezim': 'karny'})
        wynik = self.idx.load('naglowek_sprawy')
        self.assertEqual(wynik['rezim'], 'karny')

    def test_meta_pola_zapisuja_top_level(self):
        self.idx.init()
        self.idx.save('_meta_etap', {'etap': 'BRIEF_OK'})
        state = self.idx.load_all()
        self.assertEqual(state.get('etap'), 'BRIEF_OK')

    def test_checkpoint_tworzy_osobny_plik(self):
        self.idx.init()
        self.idx.save('naglowek_sprawy', {'sygnatura': 'II K 9999/26'})
        sciezka = self.idx.checkpoint('po-brief')
        self.assertTrue(Path(sciezka).exists())

    def test_status_zwraca_komponenty(self):
        self.idx.init()
        self.idx.save('dokumenty', {'lista': [], 'liczba': 0})
        status = self.idx.status()
        self.assertIn('dokumenty', status['komponenty_zapisane'])


class TestDanacoBrief(unittest.TestCase):
    """DanacoBrief — twarde wymuszenia 5 pól."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_brief_blokuje_krotki_cel(self):
        from danaco_brief.brief import uruchom_brief, BriefError
        with self.assertRaises(BriefError) as ctx:
            uruchom_brief(self.tmpdir, {
                'sygnatura': 'II K 9999/26',
                'rezim': 'karny',
                'rola_strony': 'oskarzony',
                'cel_procesowy': 'krótki',  # < 15 znaków
                'tryb_pracy': 'BOOTSTRAP',
            })
        self.assertIn('zbyt ogólny', str(ctx.exception))

    def test_brief_blokuje_zly_rezim(self):
        from danaco_brief.brief import uruchom_brief, BriefError
        with self.assertRaises(BriefError) as ctx:
            uruchom_brief(self.tmpdir, {
                'sygnatura': 'II K 9999/26',
                'rezim': 'wymyslony',  # nieprawidłowy
                'rola_strony': 'oskarzony',
                'cel_procesowy': 'pełny opis celu procesowego operacyjny',
                'tryb_pracy': 'BOOTSTRAP',
            })
        # Komunikat błędu powinien wskazywać na pole reżim i wymienić dozwolone wartości
        msg = str(ctx.exception)
        self.assertIn('reżim', msg.lower())
        self.assertIn('cywilny', msg)  # jedna z dozwolonych musi być w komunikacie

    def test_brief_blokuje_zly_tryb(self):
        from danaco_brief.brief import uruchom_brief, BriefError
        with self.assertRaises(BriefError):
            uruchom_brief(self.tmpdir, {
                'sygnatura': 'II K 9999/26',
                'rezim': 'karny',
                'rola_strony': 'oskarzony',
                'cel_procesowy': 'pełny opis celu procesowego',
                'tryb_pracy': 'XYZ',  # nieprawidłowy
            })

    def test_brief_blokuje_sygnature_bez_cyfr(self):
        from danaco_brief.brief import uruchom_brief, BriefError
        with self.assertRaises(BriefError):
            uruchom_brief(self.tmpdir, {
                'sygnatura': 'NIEMA',  # brak cyfr i /
                'rezim': 'karny',
                'rola_strony': 'oskarzony',
                'cel_procesowy': 'pełny opis celu procesowego',
                'tryb_pracy': 'BOOTSTRAP',
            })

    def test_brief_poprawny_zapisuje_vault(self):
        from danaco_brief.brief import uruchom_brief
        wynik = uruchom_brief(self.tmpdir, {
            'sygnatura': 'II K 9999/26',
            'rezim': 'karny',
            'rola_strony': 'oskarzony',
            'cel_procesowy': 'uchylenie wyroku z umorzeniem postępowania',
            'tryb_pracy': 'BOOTSTRAP',
        })
        self.assertTrue(wynik['ok'])
        self.assertEqual(wynik['nastepny_modul']['modul'], 'DanacoCompas')

    def test_brief_routing_dla_trybow(self):
        from danaco_brief.brief import _wybierz_nastepny_modul
        # BOOTSTRAP/DELTA → Compas
        self.assertEqual(_wybierz_nastepny_modul('BOOTSTRAP')['modul'], 'DanacoCompas')
        self.assertEqual(_wybierz_nastepny_modul('DELTA')['modul'], 'DanacoCompas')
        # ANALIZA → Ratio
        self.assertEqual(_wybierz_nastepny_modul('ANALIZA')['modul'], 'DanacoRatio')
        # PISMO → Draft
        self.assertEqual(_wybierz_nastepny_modul('PISMO')['modul'], 'DanacoDraft')


class TestDanacoCompas(unittest.TestCase):
    """DanacoCompas — walidacja COVERAGE i wymóg RDZEŃ."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()
        from danaco_brief.brief import uruchom_brief
        uruchom_brief(self.tmpdir, {
            'sygnatura': 'II K 9999/26',
            'rezim': 'karny',
            'rola_strony': 'oskarzony',
            'cel_procesowy': 'uchylenie wyroku z umorzeniem postępowania',
            'tryb_pracy': 'BOOTSTRAP',
        })

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_compas_blokuje_brak_rdzen(self):
        from danaco_compas.compas import uruchom_compas, CompasError
        with self.assertRaises(CompasError) as ctx:
            uruchom_compas(self.tmpdir, 'II K 9999/26', dokumenty=[
                {'doc_id': 'D-01', 'nazwa': 'Pismo', 'rola': 'TŁO',
                 'kluczowe_fakty': 'Treść 30 znaków minimum xxxxxx'}
            ])
        self.assertIn('RDZEŃ', str(ctx.exception))

    def test_compas_blokuje_krotkie_fakty(self):
        from danaco_compas.compas import uruchom_compas, CompasError
        with self.assertRaises(CompasError):
            uruchom_compas(self.tmpdir, 'II K 9999/26', dokumenty=[
                {'doc_id': 'D-01', 'nazwa': 'X', 'rola': 'RDZEŃ',
                 'kluczowe_fakty': 'krótkie'},  # < 20 znaków
                {'doc_id': 'D-02', 'nazwa': 'Y', 'rola': 'RDZEŃ',
                 'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne'}
            ])

    def test_compas_blokuje_zly_doc_id(self):
        from danaco_compas.compas import uruchom_compas, CompasError
        with self.assertRaises(CompasError):
            uruchom_compas(self.tmpdir, 'II K 9999/26', dokumenty=[
                {'doc_id': 'X-01', 'nazwa': 'X', 'rola': 'RDZEŃ',
                 'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne'},
                {'doc_id': 'D-02', 'nazwa': 'Y', 'rola': 'RDZEŃ',
                 'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne'}
            ])

    def test_compas_poprawny(self):
        from danaco_compas.compas import uruchom_compas
        wynik = uruchom_compas(self.tmpdir, 'II K 9999/26', dokumenty=[
            {'doc_id': 'D-01', 'nazwa': 'Akt oskarżenia', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'Zarzut art. 300 §2 k.k. szczegółowo opisany'},
            {'doc_id': 'D-02', 'nazwa': 'Wyrok', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'Skazanie 10 m-cy POW zaw., grzywna 300 stawek'}
        ])
        self.assertTrue(wynik['ok'])
        self.assertEqual(wynik['liczba_dokumentow'], 2)
        self.assertEqual(wynik['nastepny_modul']['modul'], 'DanacoRatio')


class TestDanacoRatio(unittest.TestCase):
    """DanacoRatio — bramka źródłowa, walidacje subsumpcji/PVP."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()
        from danaco_brief.brief import uruchom_brief
        from danaco_compas.compas import uruchom_compas
        uruchom_brief(self.tmpdir, {
            'sygnatura': 'II K 9999/26', 'rezim': 'karny', 'rola_strony': 'oskarzony',
            'cel_procesowy': 'uchylenie wyroku z umorzeniem postępowania',
            'tryb_pracy': 'BOOTSTRAP',
        })
        uruchom_compas(self.tmpdir, 'II K 9999/26', dokumenty=[
            {'doc_id': 'D-01', 'nazwa': 'X', 'rola': 'RDZEŃ', 'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne'},
            {'doc_id': 'D-02', 'nazwa': 'Y', 'rola': 'RDZEŃ', 'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne'}
        ])

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def _baza_analizy(self):
        return {
            'subsumpcje': [
                {'przedmiot': 'Test', 'norma_prawna': 'art. 300 § 2 k.k.',
                 'fakty': 'X', 'wynik': 'Y', 'zrodla_dokumenty': ['D-01']}
            ],
            'rejestr_argumentow': [
                {'kategoria': 'ATUT_WLASNY', 'tresc': 'X'},
                {'kategoria': 'ATUT_PRZECIWNIKA', 'tresc': 'Y'},
                {'kategoria': 'KONTRARGUMENT', 'tresc': 'Z'},
            ],
            'macierz_ryzyka': [
                {'kategoria': 'PROCESOWE', 'profil': 'NISKI', 'opis': 'X', 'mitigacja': 'Y'},
                {'kategoria': 'DOWODOWE', 'profil': 'ŚREDNI', 'opis': 'X', 'mitigacja': 'Y'},
                {'kategoria': 'KOSZTOWE', 'profil': 'NISKI', 'opis': 'X', 'mitigacja': 'Y'},
            ],
            'pvp': {
                'warianty': {
                    'A': {'teoria_sprawy': 'A', 'srodki': ['x'], 'ocena_ryzyka': 'NISKIE', 'szanse_powodzenia': '60%'},
                    'B': {'teoria_sprawy': 'B', 'srodki': ['x'], 'ocena_ryzyka': 'NISKIE', 'szanse_powodzenia': '70%'},
                    'C': {'teoria_sprawy': 'C', 'srodki': ['x'], 'ocena_ryzyka': 'WYSOKIE', 'szanse_powodzenia': '40%'},
                }
            },
            'rekomendacja': {'wybrany_wariant': 'B', 'uzasadnienie': 'Najwyższe szanse najniższe ryzyko'},
        }

    def test_ratio_blokuje_nieznany_d_id(self):
        from danaco_ratio.ratio import uruchom_ratio, RatioError
        analiza = self._baza_analizy()
        analiza['subsumpcje'][0]['zrodla_dokumenty'] = ['D-99']  # nieznany
        with self.assertRaises(RatioError) as ctx:
            uruchom_ratio(self.tmpdir, 'II K 9999/26', **analiza)
        self.assertIn('D-99', str(ctx.exception))

    def test_ratio_blokuje_brak_atutu_przeciwnika(self):
        from danaco_ratio.ratio import uruchom_ratio, RatioError
        analiza = self._baza_analizy()
        analiza['rejestr_argumentow'] = [
            {'kategoria': 'ATUT_WLASNY', 'tresc': 'X'},
            {'kategoria': 'ATUT_WLASNY', 'tresc': 'Y'},
            {'kategoria': 'ATUT_WLASNY', 'tresc': 'Z'},
        ]
        with self.assertRaises(RatioError) as ctx:
            uruchom_ratio(self.tmpdir, 'II K 9999/26', **analiza)
        self.assertIn('ATUT_PRZECIWNIKA', str(ctx.exception))

    def test_ratio_blokuje_pvp_bez_warianta_C(self):
        from danaco_ratio.ratio import uruchom_ratio, RatioError
        analiza = self._baza_analizy()
        del analiza['pvp']['warianty']['C']
        with self.assertRaises(RatioError):
            uruchom_ratio(self.tmpdir, 'II K 9999/26', **analiza)

    def test_ratio_blokuje_krotka_rekomendacje(self):
        from danaco_ratio.ratio import uruchom_ratio, RatioError
        analiza = self._baza_analizy()
        analiza['rekomendacja']['uzasadnienie'] = 'X'  # < 30 znaków
        with self.assertRaises(RatioError):
            uruchom_ratio(self.tmpdir, 'II K 9999/26', **analiza)

    def test_ratio_poprawny(self):
        from danaco_ratio.ratio import uruchom_ratio
        analiza = self._baza_analizy()
        wynik = uruchom_ratio(self.tmpdir, 'II K 9999/26', **analiza)
        self.assertTrue(wynik['ok'])
        self.assertEqual(wynik['wybrany_wariant'], 'B')


class TestDanacoDraft(unittest.TestCase):
    """DanacoDraft — kompilacja pisma + bramka 4 narracyjności."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()
        # Kompletny setup do Drafta
        from danaco_brief.brief import uruchom_brief
        from danaco_compas.compas import uruchom_compas
        from danaco_ratio.ratio import uruchom_ratio
        uruchom_brief(self.tmpdir, {
            'sygnatura': 'II K 9999/26', 'rezim': 'karny', 'rola_strony': 'oskarzony',
            'cel_procesowy': 'uchylenie wyroku z umorzeniem', 'tryb_pracy': 'BOOTSTRAP',
        })
        uruchom_compas(self.tmpdir, 'II K 9999/26', dokumenty=[
            {'doc_id': 'D-01', 'nazwa': 'X', 'rola': 'RDZEŃ', 'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne'},
            {'doc_id': 'D-02', 'nazwa': 'Y', 'rola': 'RDZEŃ', 'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne'},
        ])
        uruchom_ratio(
            root=self.tmpdir, sygnatura='II K 9999/26',
            subsumpcje=[{'przedmiot': 'Test', 'norma_prawna': 'art. 300 § 2 k.k.',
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

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def _baza_drafta(self):
        return {
            'profil_pisma': 'apelacja',
            'komparycja': {
                'oznaczenie_sadu': 'Sąd Okręgowy w Bielsku-Białej',
                'sygnatura': 'II K 9999/26',
                'strony': 'Oskarżony: NN',
                'oznaczenie_pisma': 'APELACJA',
            },
            'petitum': [{'tresc': 'uchylenie zaskarżonego wyroku w całości'}],
            'uzasadnienie': [
                {'tytul': 'I. Stan faktyczny',
                 'tresc': ('Zaskarżonym wyrokiem Sąd Rejonowy skazał oskarżonego za czyn '
                           'z art. 300 §2 k.k. na karę pozbawienia wolności oraz grzywnę. ') * 2},
                {'tytul': 'II. Zarzut',
                 'tresc': 'Naruszenie art. 17 §1 pkt 7 k.p.k. — postępowanie powinno zostać umorzone na podstawie ne bis in idem. ' * 3},
                {'tytul': 'III. Wnioski',
                 'tresc': ('Mając na uwadze powyższe argumenty wnoszę o uchylenie '
                           'zaskarżonego wyroku w całości i umorzenie postępowania '
                           'na podstawie art. 17 §1 pkt 7 k.p.k. — por. wyrok SN z dnia '
                           '12 września 2018 r., sygn. V KK 234/18, oraz linia '
                           'orzecznicza nr 5 Danaco LEX. ') * 2},
            ],
        }

    def test_draft_blokuje_zly_profil(self):
        from danaco_draft.draft import uruchom_draft, DraftError
        d = self._baza_drafta()
        d['profil_pisma'] = 'wymyslony'
        with self.assertRaises(DraftError):
            uruchom_draft(self.tmpdir, 'II K 9999/26', **d)

    def test_draft_blokuje_brak_komparycji(self):
        from danaco_draft.draft import uruchom_draft, DraftError
        d = self._baza_drafta()
        d['komparycja']['oznaczenie_sadu'] = ''
        with self.assertRaises(DraftError):
            uruchom_draft(self.tmpdir, 'II K 9999/26', **d)

    def test_draft_blokuje_male_uzasadnienie(self):
        from danaco_draft.draft import uruchom_draft, DraftError
        d = self._baza_drafta()
        d['uzasadnienie'] = [d['uzasadnienie'][0]]  # tylko 1 sekcja
        with self.assertRaises(DraftError):
            uruchom_draft(self.tmpdir, 'II K 9999/26', **d)

    def test_draft_blokuje_hedging(self):
        from danaco_draft.draft import uruchom_draft, DraftError
        d = self._baza_drafta()
        d['uzasadnienie'][1]['tresc'] = 'Wydaje się, że prawdopodobnie doszło do naruszenia. ' * 5
        with self.assertRaises(DraftError) as ctx:
            uruchom_draft(self.tmpdir, 'II K 9999/26', **d)
        self.assertTrue('hedging' in str(ctx.exception).lower() or 'narracyjność' in str(ctx.exception).lower())

    def test_draft_poprawny_bez_docx(self):
        from danaco_draft.draft import uruchom_draft
        d = self._baza_drafta()
        wynik = uruchom_draft(self.tmpdir, 'II K 9999/26', generuj_docx=False, **d)
        self.assertTrue(wynik['ok'])
        self.assertEqual(wynik['profil_pisma'], 'apelacja')


class TestDanacoAudit(unittest.TestCase):
    """DanacoAudit — Gate 0-4 + lista kontrolna."""

    def setUp(self):
        # Pełen pipeline do Audita
        self.tmpdir = tempfile.mkdtemp()
        from danaco_brief.brief import uruchom_brief
        from danaco_compas.compas import uruchom_compas
        from danaco_ratio.ratio import uruchom_ratio
        from danaco_draft.draft import uruchom_draft
        uruchom_brief(self.tmpdir, {
            'sygnatura': 'II K 9999/26', 'rezim': 'karny', 'rola_strony': 'oskarzony',
            'cel_procesowy': 'uchylenie wyroku z umorzeniem', 'tryb_pracy': 'BOOTSTRAP',
        })
        uruchom_compas(self.tmpdir, 'II K 9999/26', dokumenty=[
            {'doc_id': 'D-01', 'nazwa': 'X', 'rola': 'RDZEŃ', 'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne'},
            {'doc_id': 'D-02', 'nazwa': 'Y', 'rola': 'RDZEŃ', 'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne'},
        ])
        uruchom_ratio(
            root=self.tmpdir, sygnatura='II K 9999/26',
            subsumpcje=[{'przedmiot': 'Test', 'norma_prawna': 'art. 300 § 2 k.k.',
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
            root=self.tmpdir, sygnatura='II K 9999/26',
            profil_pisma='apelacja',
            komparycja={'oznaczenie_sadu': 'SO Bielsko', 'sygnatura': 'II K 9999/26',
                         'strony': 'Oskarżony', 'oznaczenie_pisma': 'APELACJA'},
            petitum=[{'tresc': 'uchylenie wyroku w całości'}],
            uzasadnienie=[
                {'tytul': 'I.', 'tresc': 'Stan faktyczny pełen narracji procesowej z konkretami. ' * 5},
                {'tytul': 'II.', 'tresc': ('Zarzut naruszenia art. 17 §1 pkt 7 k.p.k. szczegółowo, por. wyrok SN z 12.09.2018 r., V KK 234/18. ') * 5},
                {'tytul': 'III.', 'tresc': 'Wnioski końcowe powtarzające petitum w narracji. ' * 5},
            ],
        )

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_audit_kompletny_pipeline_5z5_pass(self):
        from danaco_audit.audit import uruchom_audit
        wynik = uruchom_audit(self.tmpdir, 'II K 9999/26')
        self.assertTrue(wynik['ostateczna_zgodnosc'])
        self.assertEqual(wynik['liczba_blokad_krytycznych'], 0)
        for g in ('gate0', 'gate1', 'gate2', 'gate3', 'gate4'):
            self.assertTrue(wynik['gates'][g], f"{g} nie passed")

    def test_audit_lista_kontrolna_15z15(self):
        from danaco_audit.audit import uruchom_audit
        wynik = uruchom_audit(self.tmpdir, 'II K 9999/26')
        self.assertEqual(wynik['lista_kontrolna_pass'], 15)

    def test_audit_gate0_blokuje_zly_rezim(self):
        # Gate 0: profil pozew w sprawie karnej = blokada
        from danaco_index.index import DanacoIndex
        from danaco_audit.audit import uruchom_audit, AuditError
        idx = DanacoIndex(self.tmpdir, 'II K 9999/26')
        # Wymuś zły profil w drafcie
        draft = idx.load('draft_pisma')
        draft['profil_pisma'] = 'pozew'  # cywilny w karnej
        idx.save('draft_pisma', draft)
        with self.assertRaises(AuditError):
            uruchom_audit(self.tmpdir, 'II K 9999/26')


class TestLexNavigator(unittest.TestCase):
    """LexNavigator — wyszukiwanie w bazach LEX."""

    @classmethod
    def setUpClass(cls):
        try:
            from danaco_lex.navigator import LexNavigator
            cls.nav = LexNavigator()
            cls.dostepny = True
        except FileNotFoundError:
            cls.dostepny = False

    def setUp(self):
        if not self.dostepny:
            self.skipTest("Bazy LEX niedostępne")

    def test_lista_kodeksow_zawiera_kodeksy_podstawowe(self):
        # Pełna baza Danaco LEX (07.10.2026) zna wszystkie akty; lista to skróty walidatorów.
        kodeksy = self.nav.lista_kodeksow()
        self.assertIn('KK', kodeksy)
        self.assertIn('KPK', kodeksy)
        self.assertIn('KC', kodeksy)
        self.assertIn('KPC', kodeksy)

    def test_orzecznictwo_dla_przepisu_z_pelnej_bazy(self):
        klucze = self.nav.znajdz_orzeczenia_dla_przepisu("art. 505 k.p.c.")
        self.assertGreaterEqual(len(klucze), 3)
        self.assertTrue(all(k.startswith("lex:") for k in klucze))

    def test_normalizacja_klucza_przepisu(self):
        from danaco_lex.navigator import LexNavigator
        warianty = LexNavigator.normalizuj_klucz_przepisu("art. 300 § 2 k.k.")
        # Powinno zawierać przynajmniej oryginalny zapis
        self.assertIn("art. 300 § 2 k.k.", warianty)

    def test_wzmocnienie_dla_art_286_k_k(self):
        # Popularny przepis - oszustwo
        wzm = self.nav.wzmocnij("art. 286 § 1 k.k.", max_orzeczen=2, max_linii=1)
        self.assertGreater(len(wzm), 0)
        # Sprawdź strukturę pierwszego orzeczenia
        orzeczenia = [w for w in wzm if w['typ'] == 'orzeczenie']
        if orzeczenia:
            o = orzeczenia[0]
            self.assertIn('sygnatura', o)
            self.assertIn('sad', o)
            self.assertIn('data', o)

    def test_pokaz_artykul_KK_300(self):
        tekst = self.nav.pokaz_artykul("KK", "300")
        self.assertIn("Art.", tekst)
        self.assertIn("300", tekst)
        # Powinien zawierać paragrafy
        self.assertIn("§", tekst)

    def test_pokaz_artykul_KPK_17(self):
        tekst = self.nav.pokaz_artykul("KPK", "17")
        self.assertIn("nie wszczyna się postępowania", tekst.lower())


class TestWorkflowRouter(unittest.TestCase):
    """workflow.py — router etapów."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_detect_etap_start_dla_pustego(self):
        from workflow import detect_etap
        self.assertEqual(detect_etap({}), 'START')

    def test_detect_etap_brief_ok(self):
        from workflow import detect_etap
        state = {'naglowek_sprawy': {'sygnatura': 'X'}}
        self.assertEqual(detect_etap(state), 'BRIEF_OK')

    def test_detect_etap_compas_ok(self):
        from workflow import detect_etap
        state = {
            'naglowek_sprawy': {'sygnatura': 'X'},
            'dokumenty': {'lista': [{'doc_id': 'D-01'}]},
        }
        self.assertEqual(detect_etap(state), 'COMPAS_OK')

    def test_detect_etap_audit_ok(self):
        from workflow import detect_etap
        state = {
            'naglowek_sprawy': {'sygnatura': 'X'},
            'dokumenty': {'lista': [{'doc_id': 'D-01'}]},
            'rekomendacja_strategiczna': {'wybrany_wariant': 'B'},
            'strategia_zatwierdzona': {'wariant': 'B'},
            'draft_pisma': {'profil_pisma': 'apelacja'},
            'audit_wynik': {'ostateczna_zgodnosc': True},
        }
        self.assertEqual(detect_etap(state), 'AUDIT_OK')


class TestE2EPipeline(unittest.TestCase):
    """End-to-end test pełnego pipeline na sprawie testowej."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_e2e_full_pipeline_brief_to_audit(self):
        from danaco_brief.brief import uruchom_brief
        from danaco_compas.compas import uruchom_compas
        from danaco_ratio.ratio import uruchom_ratio
        from danaco_draft.draft import uruchom_draft
        from danaco_audit.audit import uruchom_audit
        SYG = 'II K 9999/26'

        # 1. Brief
        b = uruchom_brief(self.tmpdir, {
            'sygnatura': SYG, 'rezim': 'karny', 'rola_strony': 'oskarzony',
            'cel_procesowy': 'uchylenie wyroku z umorzeniem postępowania',
            'tryb_pracy': 'BOOTSTRAP',
        })
        self.assertTrue(b['ok'])

        # 2. Compas
        c = uruchom_compas(self.tmpdir, SYG, dokumenty=[
            {'doc_id': 'D-01', 'nazwa': 'AO', 'rola': 'RDZEŃ', 'kluczowe_fakty': 'wystarczająco długie fakty mer'},
            {'doc_id': 'D-02', 'nazwa': 'Wyr', 'rola': 'RDZEŃ', 'kluczowe_fakty': 'wystarczająco długie fakty mer'},
        ])
        self.assertTrue(c['ok'])

        # 3. Ratio
        r = uruchom_ratio(
            root=self.tmpdir, sygnatura=SYG,
            subsumpcje=[
                {'przedmiot': 'Z1', 'norma_prawna': 'art. 300 § 2 k.k.',
                 'fakty': 'X', 'wynik': 'Y', 'zrodla_dokumenty': ['D-01', 'D-02']}
            ],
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
        self.assertTrue(r['ok'])

        # 4. Draft
        d = uruchom_draft(
            root=self.tmpdir, sygnatura=SYG, profil_pisma='apelacja',
            komparycja={'oznaczenie_sadu': 'SO Bielsko', 'sygnatura': SYG,
                         'strony': 'Oskarżony', 'oznaczenie_pisma': 'APELACJA'},
            petitum=[{'tresc': 'uchylenie wyroku w całości'}],
            uzasadnienie=[
                {'tytul': 'I.', 'tresc': 'Stan faktyczny pełen narracji procesowej z konkretami. ' * 5},
                {'tytul': 'II.', 'tresc': ('Zarzut naruszenia art. 17 §1 pkt 7 k.p.k. szczegółowo, por. wyrok SN z 12.09.2018 r., V KK 234/18. ') * 5},
                {'tytul': 'III.', 'tresc': 'Wnioski końcowe powtarzające petitum w narracji. ' * 5},
            ],
        )
        self.assertTrue(d['ok'])

        # 5. Audit
        a = uruchom_audit(self.tmpdir, SYG)
        self.assertTrue(a['ostateczna_zgodnosc'])
        self.assertEqual(a['lista_kontrolna_pass'], 15)



class TestDanacoRegenerator(unittest.TestCase):
    """DanacoRegenerator — auto-regeneracja MAPA_AKT i KARTA_KONTROLNA po triggerach."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_is_trigger_dla_dokumentow(self):
        from danaco_index.regenerator import is_trigger
        # Trigger: dokumenty (Compas), draft_pisma (Draft), subsumpcje (Ratio)
        self.assertTrue(is_trigger('dokumenty'))
        self.assertTrue(is_trigger('os_chronologiczna'))
        self.assertTrue(is_trigger('draft_pisma'))
        self.assertTrue(is_trigger('subsumpcje'))
        self.assertTrue(is_trigger('audit_wynik'))
        # Trigger: zmiana etapu
        self.assertTrue(is_trigger('_meta_etap'))

    def test_is_trigger_pomija_meta_techniczne(self):
        from danaco_index.regenerator import is_trigger
        # Nie trigger: czas, bookkeeping
        self.assertFalse(is_trigger('_meta_znacznik_czasu'))
        self.assertFalse(is_trigger('_meta_blokady_aktywne'))
        self.assertFalse(is_trigger('bramka4_wstepna'))
        self.assertFalse(is_trigger('profil_pisma_uzyty'))
        self.assertFalse(is_trigger('sciezka_docx'))

    def test_regeneruje_po_dodaniu_dokumentu(self):
        """Po Compas (TRIGGER dokumenty) MAPA_AKT.md + KARTA_KONTROLNA.md istnieją."""
        from danaco_brief.brief import uruchom_brief
        from danaco_compas.compas import uruchom_compas
        SYG = 'II K 9999/26'
        # Brief
        uruchom_brief(self.tmpdir, {
            'sygnatura': SYG, 'rezim': 'karny', 'rola_strony': 'oskarzony',
            'cel_procesowy': 'uchylenie wyroku z umorzeniem', 'tryb_pracy': 'BOOTSTRAP',
        })
        # Compas
        uruchom_compas(self.tmpdir, SYG, dokumenty=[
            {'doc_id': 'D-01', 'nazwa': 'X', 'rola': 'RDZEŃ', 'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne'},
            {'doc_id': 'D-02', 'nazwa': 'Y', 'rola': 'RDZEŃ', 'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne'},
        ])
        # Sprawdź pliki
        sciezka_sprawy = Path(self.tmpdir) / 'Danaco_LexAI_Pro_II-K-9999-26'
        # Regen może być wyłączony przez DANACO_NO_REGEN=1 — wtedy testy pomijamy
        import os
        if os.environ.get('DANACO_NO_REGEN') == '1':
            self.skipTest("DANACO_NO_REGEN=1 — regeneracja wyłączona globalnie")
        self.assertTrue((sciezka_sprawy / 'MAPA_AKT.md').exists(),
                         'MAPA_AKT.md powinien być wygenerowany po Compas')
        self.assertTrue((sciezka_sprawy / 'KARTA_KONTROLNA.md').exists(),
                         'KARTA_KONTROLNA.md powinien być wygenerowany po Compas')

    def test_mapa_akt_zawiera_dokumenty(self):
        """MAPA_AKT.md powinna zawierać tabelę dokumentów."""
        from danaco_brief.brief import uruchom_brief
        from danaco_compas.compas import uruchom_compas
        import os
        if os.environ.get('DANACO_NO_REGEN') == '1':
            self.skipTest("DANACO_NO_REGEN=1")
        SYG = 'II K 9999/26'
        uruchom_brief(self.tmpdir, {
            'sygnatura': SYG, 'rezim': 'karny', 'rola_strony': 'oskarzony',
            'cel_procesowy': 'uchylenie wyroku z umorzeniem', 'tryb_pracy': 'BOOTSTRAP',
        })
        uruchom_compas(self.tmpdir, SYG, dokumenty=[
            {'doc_id': 'D-01', 'nazwa': 'AktOskarzenia', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne dotyczące zarzutu'},
            {'doc_id': 'D-02', 'nazwa': 'WyrokSadu', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne o skazaniu'},
        ])
        mapa = (Path(self.tmpdir) / 'Danaco_LexAI_Pro_II-K-9999-26' / 'MAPA_AKT.md').read_text(encoding='utf-8')
        self.assertIn('D-01', mapa)
        self.assertIn('AktOskarzenia', mapa)
        self.assertIn('WyrokSadu', mapa)
        self.assertIn('Dokumenty w aktach (2 pozycji)', mapa)

    def test_karta_kontrolna_aktualizuje_etap_po_audit(self):
        """KARTA_KONTROLNA.md powinna pokazać 5/5 punkt kontrolny po Audit."""
        import os
        if os.environ.get('DANACO_NO_REGEN') == '1':
            self.skipTest("DANACO_NO_REGEN=1")
        from danaco_brief.brief import uruchom_brief
        from danaco_compas.compas import uruchom_compas
        from danaco_ratio.ratio import uruchom_ratio
        from danaco_draft.draft import uruchom_draft
        from danaco_audit.audit import uruchom_audit
        SYG = 'II K 9999/26'
        uruchom_brief(self.tmpdir, {
            'sygnatura': SYG, 'rezim': 'karny', 'rola_strony': 'oskarzony',
            'cel_procesowy': 'uchylenie wyroku z umorzeniem', 'tryb_pracy': 'BOOTSTRAP',
        })
        uruchom_compas(self.tmpdir, SYG, dokumenty=[
            {'doc_id': 'D-01', 'nazwa': 'X', 'rola': 'RDZEŃ', 'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne'},
            {'doc_id': 'D-02', 'nazwa': 'Y', 'rola': 'RDZEŃ', 'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne'},
        ])
        uruchom_ratio(
            root=self.tmpdir, sygnatura=SYG,
            subsumpcje=[{'przedmiot': 'Z', 'norma_prawna': 'art. 300 § 2 k.k.',
                          'fakty': 'X', 'wynik': 'Y', 'zrodla_dokumenty': ['D-01']}],
            rejestr_argumentow=[{'kategoria': 'ATUT_WLASNY', 'tresc': 'X'},
                                  {'kategoria': 'ATUT_PRZECIWNIKA', 'tresc': 'Y'},
                                  {'kategoria': 'KONTRARGUMENT', 'tresc': 'Z'}],
            macierz_ryzyka=[{'kategoria': 'PROCESOWE', 'profil': 'NISKI', 'opis': 'X', 'mitigacja': 'Y'},
                              {'kategoria': 'DOWODOWE', 'profil': 'ŚREDNI', 'opis': 'X', 'mitigacja': 'Y'},
                              {'kategoria': 'KOSZTOWE', 'profil': 'NISKI', 'opis': 'X', 'mitigacja': 'Y'}],
            pvp={'warianty': {
                'A': {'teoria_sprawy': 'A', 'srodki': ['x'], 'ocena_ryzyka': 'NISKIE', 'szanse_powodzenia': '60%'},
                'B': {'teoria_sprawy': 'B', 'srodki': ['x'], 'ocena_ryzyka': 'NISKIE', 'szanse_powodzenia': '70%'},
                'C': {'teoria_sprawy': 'C', 'srodki': ['x'], 'ocena_ryzyka': 'WYSOKIE', 'szanse_powodzenia': '40%'},
            }},
            rekomendacja={'wybrany_wariant': 'B', 'uzasadnienie': 'Najwyższe szanse najniższe ryzyko strategii'},
        )
        uruchom_draft(
            root=self.tmpdir, sygnatura=SYG, profil_pisma='apelacja',
            komparycja={'oznaczenie_sadu': 'SO Test', 'sygnatura': SYG,
                         'strony': 'Oskarżony', 'oznaczenie_pisma': 'APELACJA'},
            petitum=[{'tresc': 'uchylenie wyroku'}],
            uzasadnienie=[
                {'tytul': 'I.', 'tresc': 'Stan faktyczny opisany szczegółowo z konkretami liczbowymi. ' * 5},
                {'tytul': 'II.', 'tresc': ('Zarzut naruszenia art. 17 §1 pkt 7 k.p.k. szczegółowo, por. wyrok SN z 12.09.2018 r., V KK 234/18. ') * 5},
                {'tytul': 'III.', 'tresc': 'Wnioski końcowe powtarzające petitum w narracji. ' * 5},
            ],
        )
        uruchom_audit(self.tmpdir, SYG)
        karta = (Path(self.tmpdir) / 'Danaco_LexAI_Pro_II-K-9999-26' / 'KARTA_KONTROLNA.md').read_text(encoding='utf-8')
        self.assertIn('Punkt kontrolny: **5/5**', karta)
        self.assertIn('AUDIT_OK', karta)
        # Sekcje 5/5 powinny być [x]
        self.assertIn('[x] Gate 0', karta)
        self.assertIn('[x] Lista kontrolna 15/15', karta)
        self.assertIn('[x] **Ostateczna zgodność', karta)


class TestDocxBridge(unittest.TestCase):
    """DocxBridge — adapter DanacoDraft ↔ Danaco Docx MCP."""

    def test_parsuj_sad_pelny(self):
        from danaco_draft.docx_bridge import parsuj_sad
        wynik = parsuj_sad("Sąd Okręgowy w Bielsku-Białej, VII Wydz. Karny Odwoławczy")
        self.assertEqual(wynik['nazwa'], "Sąd Okręgowy w Bielsku-Białej")
        self.assertEqual(wynik['wydzial'], "VII Wydz. Karny Odwoławczy")

    def test_parsuj_sad_bez_wydzialu(self):
        from danaco_draft.docx_bridge import parsuj_sad
        wynik = parsuj_sad("Sąd Rejonowy w Cieszynie")
        self.assertEqual(wynik['nazwa'], "Sąd Rejonowy w Cieszynie")
        self.assertEqual(wynik['wydzial'], "")

    def test_parsuj_sad_pusty(self):
        from danaco_draft.docx_bridge import parsuj_sad
        wynik = parsuj_sad("")
        self.assertEqual(wynik['nazwa'], "")
        self.assertEqual(wynik['wydzial'], "")

    def test_parsuj_strony_oskarzony(self):
        from danaco_draft.docx_bridge import parsuj_strony
        wynik = parsuj_strony("Oskarżony: Jan Kowalski")
        # Default branch (':' bez specyficznego prefixu pozwany/oskarżyciel)
        self.assertIn("Jan Kowalski", wynik['imie_nazwisko'])

    def test_parsuj_strony_pozwany(self):
        from danaco_draft.docx_bridge import parsuj_strony
        wynik = parsuj_strony("Powód: NN, Pozwany: XYZ S.A.")
        self.assertEqual(wynik['imie_nazwisko'], "XYZ S.A.")

    def test_parsuj_strony_pusty(self):
        from danaco_draft.docx_bridge import parsuj_strony
        wynik = parsuj_strony("")
        self.assertEqual(wynik['imie_nazwisko'], "")

    def test_profile_to_typ_mapping(self):
        from danaco_draft.docx_bridge import PROFILE_TO_TYP
        # Wszystkie 11 profili DanacoDraft musi mieć mapowanie
        oczekiwane_profile = {
            'pozew', 'apelacja', 'zazalenie', 'skarga_kasacyjna',
            'skarga_wsa', 'odpowiedz_na_pozew', 'sprzeciw', 'wniosek',
            'odwolanie', 'subsydiarny_akt_oskarzenia', 'oswiadczenie'
        }
        for profil in oczekiwane_profile:
            self.assertIn(profil, PROFILE_TO_TYP,
                           f"Brak mapowania dla profilu '{profil}'")
        # Specyficzne mapowania (z polskimi diakrytykami w wartościach)
        self.assertEqual(PROFILE_TO_TYP['zazalenie'], 'zażalenie')
        self.assertEqual(PROFILE_TO_TYP['odwolanie'], 'odwołanie')
        self.assertEqual(PROFILE_TO_TYP['odpowiedz_na_pozew'], 'odpowiedź')

    def test_mapuj_vault_pelny_pipeline(self):
        from danaco_draft.docx_bridge import mapuj_vault_na_schemat_docx
        vault = {
            'naglowek_sprawy': {'sygnatura': 'II K 9999/26'},
            'draft_pisma': {
                'profil_pisma': 'apelacja',
                'komparycja': {
                    'oznaczenie_sadu': 'Sąd Okręgowy w Cieszynie, II Wydz. Karny',
                    'sygnatura': 'II K 9999/26',
                    'strony': 'Oskarżony: NN',
                    'oznaczenie_pisma': 'APELACJA',
                },
                'petitum': [
                    {'tresc': 'uchylenie zaskarżonego wyroku'},
                    {'tresc': 'umorzenie postępowania'},
                ],
                'uzasadnienie': [
                    {'tytul': 'I.', 'tresc': 'Stan faktyczny.'},
                    {'tytul': 'II.', 'tresc': 'Argumentacja.'},
                ],
            },
        }
        dane = mapuj_vault_na_schemat_docx(vault)
        # Sprawdzenie struktury wyjścia zgodnej z Danaco Docx
        self.assertEqual(dane['typ_pisma'], 'apelacja')
        self.assertEqual(dane['sygnatura'], 'II K 9999/26')
        self.assertEqual(dane['sad']['nazwa'], 'Sąd Okręgowy w Cieszynie')
        self.assertEqual(dane['sad']['wydzial'], 'II Wydz. Karny')
        self.assertIn('1.', dane['petitum'])
        self.assertIn('2.', dane['petitum'])
        self.assertEqual(len(dane['uzasadnienie']), 2)

    def test_mapuj_vault_petitum_string_konwersja(self):
        """Petitum jako lista dictów konwertowane na numerowany string."""
        from danaco_draft.docx_bridge import mapuj_vault_na_schemat_docx
        vault = {
            'naglowek_sprawy': {},
            'draft_pisma': {
                'profil_pisma': 'pozew',
                'komparycja': {'sygnatura': 'I C 1/26', 'oznaczenie_sadu': '', 'strony': ''},
                'petitum': [{'tresc': 'A'}, {'tresc': 'B'}, {'tresc': 'C'}],
                'uzasadnienie': [],
            },
        }
        dane = mapuj_vault_na_schemat_docx(vault)
        # 3 punkty, każdy z numeracją
        self.assertIn('1. A', dane['petitum'])
        self.assertIn('2. B', dane['petitum'])
        self.assertIn('3. C', dane['petitum'])


class TestDanacoKoszty(unittest.TestCase):
    """DanacoKoszty — kalkulator opłat sądowych."""

    def test_cywilna_pozew_100k(self):
        from danaco_koszty import oblicz_oplate_cywilna
        wynik = oblicz_oplate_cywilna(100_000, 'pozew')
        self.assertEqual(wynik['oplata_pln'], 5000.0)

    def test_cywilna_minimum_30(self):
        from danaco_koszty import oblicz_oplate_cywilna
        wynik = oblicz_oplate_cywilna(100, 'pozew')  # 5% = 5 PLN < 30
        self.assertEqual(wynik['oplata_pln'], 30)

    def test_cywilna_maksimum_200k(self):
        from danaco_koszty import oblicz_oplate_cywilna
        wynik = oblicz_oplate_cywilna(10_000_000, 'pozew')  # 5% = 500k > 200k
        self.assertEqual(wynik['oplata_pln'], 200_000)

    def test_cywilna_zazalenie_jest_1procent(self):
        from danaco_koszty import oblicz_oplate_cywilna
        wynik = oblicz_oplate_cywilna(50_000, 'zazalenie')
        self.assertEqual(wynik['oplata_pln'], 500)  # 1% z 50k

    def test_cywilna_sprzeciw_zwolniony(self):
        from danaco_koszty import oblicz_oplate_cywilna
        wynik = oblicz_oplate_cywilna(50_000, 'sprzeciw')
        self.assertEqual(wynik['oplata_pln'], 0)
        self.assertIn('zwolniony', wynik['podstawa'])

    def test_cywilna_negatywna_wartosc(self):
        from danaco_koszty import oblicz_oplate_cywilna, KosztyError
        with self.assertRaises(KosztyError):
            oblicz_oplate_cywilna(-100, 'pozew')

    def test_karna_300_stawek_po_15(self):
        """Sprawa Dariusza II K 1329/24 - grzywna 4500 PLN."""
        from danaco_koszty import oblicz_oplate_karna
        wynik = oblicz_oplate_karna(300, 15.0)
        self.assertEqual(wynik['grzywna_pln'], 4500.0)

    def test_karna_blokada_zakresu_stawek(self):
        from danaco_koszty import oblicz_oplate_karna, KosztyError
        with self.assertRaises(KosztyError):
            oblicz_oplate_karna(5, 15)  # < 10 stawek
        with self.assertRaises(KosztyError):
            oblicz_oplate_karna(600, 15)  # > 540 stawek

    def test_karna_blokada_zakresu_kwoty(self):
        from danaco_koszty import oblicz_oplate_karna, KosztyError
        with self.assertRaises(KosztyError):
            oblicz_oplate_karna(100, 5)  # < 10 PLN
        with self.assertRaises(KosztyError):
            oblicz_oplate_karna(100, 3000)  # > 2000 PLN

    def test_admin_skarga_wsa(self):
        from danaco_koszty import oblicz_oplate_administracyjna
        wynik = oblicz_oplate_administracyjna('skarga_wsa_decyzja')
        self.assertEqual(wynik['oplata_pln'], 200)

    def test_admin_kasacja_nsa(self):
        from danaco_koszty import oblicz_oplate_administracyjna
        wynik = oblicz_oplate_administracyjna('skarga_kasacyjna_nsa')
        self.assertEqual(wynik['oplata_pln'], 100)

    def test_admin_nieznany_typ(self):
        from danaco_koszty import oblicz_oplate_administracyjna, KosztyError
        with self.assertRaises(KosztyError):
            oblicz_oplate_administracyjna('wymyslony')

    def test_zwolnienie_wysokie_szanse(self):
        from danaco_koszty import ocen_zwolnienie
        # Rodzina 4 osób, dochód 3k, koszty 5k
        wynik = ocen_zwolnienie(3000, 4, 5000)
        self.assertEqual(wynik['rekomendacja'], 'WNIOSKOWAĆ')
        self.assertEqual(wynik['szanse'], 'WYSOKIE')
        self.assertEqual(wynik['przeslanki_spelnione'], 2)

    def test_zwolnienie_niskie_szanse(self):
        from danaco_koszty import ocen_zwolnienie
        # Singiel 8k, koszty 200 PLN
        wynik = ocen_zwolnienie(8000, 1, 200)
        self.assertEqual(wynik['rekomendacja'], 'NIE WNIOSKOWAĆ')
        self.assertEqual(wynik['szanse'], 'NISKIE')

    def test_zwolnienie_srednie_szanse(self):
        from danaco_koszty import ocen_zwolnienie
        # Tylko 1 przesłanka spełniona — niskie dochody, ale niskie koszty
        wynik = ocen_zwolnienie(2000, 4, 100)  # per cap 500 < 1500, ale 5% dochodu
        self.assertEqual(wynik['szanse'], 'ŚREDNIE')
        self.assertEqual(wynik['przeslanki_spelnione'], 1)

    def test_oblicz_dla_sprawy_cywilna(self):
        """Pełna integracja z vault — pozew cywilny."""
        from danaco_koszty import oblicz_dla_sprawy
        from danaco_brief.brief import uruchom_brief
        from danaco_compas.compas import uruchom_compas
        from danaco_ratio.ratio import uruchom_ratio
        from danaco_draft.draft import uruchom_draft
        import tempfile, shutil
        
        tmpdir = tempfile.mkdtemp()
        try:
            uruchom_brief(tmpdir, {
                'sygnatura': 'I C 100/26', 'rezim': 'cywilny', 'rola_strony': 'powod',
                'cel_procesowy': 'zasądzenie kwoty 80 000 zł od pozwanego',
                'tryb_pracy': 'BOOTSTRAP',
            })
            uruchom_compas(tmpdir, 'I C 100/26', dokumenty=[
                {'doc_id': 'D-01', 'nazwa': 'X', 'rola': 'RDZEŃ', 'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne'},
                {'doc_id': 'D-02', 'nazwa': 'Y', 'rola': 'RDZEŃ', 'kluczowe_fakty': 'wystarczająco długie fakty merytoryczne'},
            ])
            uruchom_ratio(
                root=tmpdir, sygnatura='I C 100/26',
                subsumpcje=[{'przedmiot': 'X', 'norma_prawna': 'art. 415 k.c.',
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
                rekomendacja={'wybrany_wariant': 'B', 'uzasadnienie': 'Najwyższe szanse najniższe ryzyko'},
            )
            uruchom_draft(
                root=tmpdir, sygnatura='I C 100/26', profil_pisma='pozew',
                komparycja={'oznaczenie_sadu': 'SR', 'sygnatura': 'I C 100/26',
                             'strony': 'Powód: NN', 'oznaczenie_pisma': 'POZEW'},
                petitum=[{'tresc': 'zasądzenie 80 000 zł'}],
                uzasadnienie=[
                    {'tytul': 'I.', 'tresc': 'Stan faktyczny pełen narracji procesowej. ' * 5},
                    {'tytul': 'II.', 'tresc': ('Zarzut naruszenia art. 415 k.c. szczegółowo, por. linia orzecznicza nr 3. ') * 5},
                    {'tytul': 'III.', 'tresc': 'Wnioski końcowe powtarzające petitum. ' * 5},
                ],
            )
            
            # Faktyczne wywołanie kalkulatora
            wynik = oblicz_dla_sprawy(tmpdir, 'I C 100/26', wartosc_zaskarzenia_pln=80_000)
            
            self.assertTrue(wynik['ok'])
            self.assertEqual(wynik['rezim'], 'cywilny')
            self.assertEqual(wynik['profil_pisma'], 'pozew')
            self.assertEqual(wynik['oplata_pln'], 4000.0)  # 5% z 80k
        finally:
            shutil.rmtree(tmpdir, ignore_errors=True)


if __name__ == '__main__':
    unittest.main()
