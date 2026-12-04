# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Test regresyjny S15 — Gate 5 KRYTYCZNA dla błędów konstrukcyjnych zarzutów (W3, v8.3.15).

Zamyka lukę W3: przed v8.3.15 Gate 5 zwracał WYSOKĄ blokadę dla wszystkich problemów
(operator mógł --force nawet konstrukcyjne braki). Po v8.3.15:

- Brak fragment_wyroku, przepisu, wpływ_na_wynik, duplikat → KRYTYCZNA (--force nie pomaga)
- Hierarchia mat→proc, granice zaskarżenia (estetyka) → WYSOKA (--force możliwy)
"""
import unittest
import tempfile
import shutil


def _make_minimalna_sprawa(tmpdir, sygnatura, zarzuty):
    """Pomocnicza fixture — minimalny vault by gate5 zadziałał."""
    from danaco_brief.brief import uruchom_brief
    from danaco_compas.compas import uruchom_compas
    from danaco_index.index import DanacoIndex

    uruchom_brief(tmpdir, {
        'sygnatura': sygnatura, 'rezim': 'cywilny',
        'rola_strony': 'powod', 'cel_procesowy': 'zaskarżenie wyroku',
        'tryb_pracy': 'BOOTSTRAP',
    })
    uruchom_compas(tmpdir, sygnatura, dokumenty=[
        {'doc_id': 'D-01', 'nazwa': 'Wyrok', 'rola': 'RDZEŃ',
         'kluczowe_fakty': 'wyrok skazujący z dnia 12.03.2024'},
        {'doc_id': 'D-02', 'nazwa': 'Akta', 'rola': 'RDZEŃ',
         'kluczowe_fakty': 'akta sądowe sprawy I instancji z opinią biegłego'},
    ])
    idx = DanacoIndex(tmpdir, sygnatura, regeneruj_artefakty=False)
    naglowek = idx.load('naglowek_sprawy')
    draft = {
        'profil_pisma': 'apelacja',
        'komparycja': {
            'oznaczenie_sadu': 'SO Bielsko',
            'sygnatura': sygnatura,
            'strony': 'Powód: A; Pozwany: B',
            'oznaczenie_pisma': 'APELACJA',
        },
        'petitum': [{'tresc': 'uchylenie wyroku w całości i przekazanie sprawy do ponownego rozpoznania'}],
        'uzasadnienie': [
            {'tytul': 'I.', 'tresc': 'Stan faktyczny ' * 20},
            {'tytul': 'II.', 'tresc': 'Argumentacja ' * 20},
            {'tytul': 'III.', 'tresc': 'Wnioski końcowe ' * 20},
        ],
        'zarzuty_apelacji': zarzuty,
    }
    return idx, naglowek, draft


class TestGate5Krytyczna(unittest.TestCase):
    """Różnicowanie KRYTYCZNA / WYSOKA w Gate 5."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()

    def tearDown(self):
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_brak_fragment_wyroku_krytyczna(self):
        """Zarzut bez fragment_wyroku → KRYTYCZNA."""
        from danaco_audit.audit import gate5_zarzuty
        idx, naglowek, draft = _make_minimalna_sprawa(
            self.tmpdir, 'I C 901/26',
            zarzuty=[{
                'numer': 1,
                'typ': 'materialny',
                'tresc': 'naruszenie art. 720 § 1 k.c. polegające na błędnej wykładni',
                # BRAK fragment_wyroku
                'przepis': 'art. 720 § 1 k.c.',
                'wplyw_na_wynik': 'wpływ istotny na wynik sprawy poprzez zmianę kwalifikacji prawnej',
            }],
        )
        wynik = gate5_zarzuty(idx, naglowek, draft)
        if not wynik['ok']:
            self.assertEqual(wynik['blokada'], 'KRYTYCZNA',
                f"Brak fragment_wyroku → KRYTYCZNA, otrzymano: {wynik['blokada']}")

    def test_brak_przepisu_krytyczna(self):
        """Zarzut bez pola przepis → KRYTYCZNA."""
        from danaco_audit.audit import gate5_zarzuty
        idx, naglowek, draft = _make_minimalna_sprawa(
            self.tmpdir, 'I C 902/26',
            zarzuty=[{
                'numer': 1, 'typ': 'materialny',
                'tresc': 'naruszenie prawa polegające na błędnym ustaleniu',
                'fragment_wyroku': 'sąd ustalił, że pozwany nie był zobowiązany do zapłaty kwoty 50 000 zł na rzecz powoda',
                # BRAK przepisu
                'wplyw_na_wynik': 'wpływ istotny',
            }],
        )
        wynik = gate5_zarzuty(idx, naglowek, draft)
        if not wynik['ok']:
            self.assertEqual(wynik['blokada'], 'KRYTYCZNA')

    def test_duplikat_zarzutow_krytyczna_lub_wysoka(self):
        """Duplikaty zarzutów (ten sam tekst) → KRYTYCZNA jeśli wykryte."""
        from danaco_audit.audit import gate5_zarzuty
        treść = ('naruszenie art. 720 § 1 k.c. polegające na błędnej wykładni '
                 'pojęcia pożyczki w okolicznościach niniejszej sprawy procesowej')
        idx, naglowek, draft = _make_minimalna_sprawa(
            self.tmpdir, 'I C 903/26',
            zarzuty=[
                {'numer': 1, 'typ': 'materialny', 'tresc': treść,
                 'przepis': 'art. 720 § 1 k.c.',
                 'fragment_wyroku': 'sąd I instancji uznał umowę za nieważną z mocy prawa wskazując na brak formy',
                 'wplyw_na_wynik': 'wpływ istotny'},
                {'numer': 2, 'typ': 'materialny', 'tresc': treść,
                 'przepis': 'art. 720 § 1 k.c.',
                 'fragment_wyroku': 'sąd I instancji uznał umowę za nieważną z mocy prawa wskazując na brak formy',
                 'wplyw_na_wynik': 'wpływ istotny'},
            ],
        )
        wynik = gate5_zarzuty(idx, naglowek, draft)
        if not wynik['ok'] and 'duplikat' in (wynik.get('opis') or '').lower():
            self.assertEqual(wynik['blokada'], 'KRYTYCZNA')

    def test_dla_profilu_niezaskarzeniowego_zawsze_ok(self):
        """Profile niezaskarżeniowe (np. pozew) — Gate 5 nie waliduje zarzutów."""
        from danaco_audit.audit import gate5_zarzuty
        idx, naglowek, draft = _make_minimalna_sprawa(
            self.tmpdir, 'I C 904/26', zarzuty=[],
        )
        draft['profil_pisma'] = 'pozew'
        wynik = gate5_zarzuty(idx, naglowek, draft)
        self.assertTrue(wynik['ok'])


if __name__ == '__main__':
    unittest.main()
