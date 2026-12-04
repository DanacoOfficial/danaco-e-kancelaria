# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy walidatorów inżynierskich z Sesji S2 (Danaco LexAI Pro 8.3.3).

Pokrywa 4 nowe walidatory:
- waliduj_brak_placeholderow (draft.py)
- waliduj_bibliografie_obowiazkowa (draft.py)
- waliduj_pelna_kotwica_subsumpcji (ratio.py)
- waliduj_argumenty_nieoczywiste (compas.py)

Wzorce wg instrukcji modułów (sekcje "ROZSZERZENIE JAKOŚCIOWE", "Nowe wymuszenie").
"""

import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))


# ─── waliduj_brak_placeholderow (draft.py) ───────────────────────────────────

class TestPlaceholderyDraft:
    """Walidator placeholderów — pismo bez nieuzupełnionych [DANE ODBIORCY] itp."""

    def test_S2_01_pismo_bez_placeholderow_OK(self):
        from danaco_draft.draft import waliduj_brak_placeholderow

        draft = {
            'komparycja': {
                'oznaczenie_sadu': 'Sąd Okręgowy w Bielsku-Białej',
                'sygnatura': 'II K 1329/24',
                'strony': 'Oskarżony: Jan Kowalski',
                'oznaczenie_pisma': 'APELACJA',
            },
            'petitum': [{'tresc': 'uchylenie zaskarżonego wyroku'}],
            'uzasadnienie': [
                {'tytul': 'I. Stan', 'tresc': 'Konkretne fakty z akt sprawy.'},
            ],
            'zalaczniki': ['Pełnomocnictwo'],
        }
        problemy = waliduj_brak_placeholderow(draft)
        assert problemy == [], f"Pismo czyste — nie powinno mieć problemów: {problemy}"

    def test_S2_02_placeholder_w_komparycji_wykryty(self):
        from danaco_draft.draft import waliduj_brak_placeholderow

        draft = {
            'komparycja': {
                'oznaczenie_sadu': '[DANE ODBIORCY]',
                'sygnatura': 'II K 1329/24',
                'strony': 'NN',
                'oznaczenie_pisma': 'APELACJA',
            },
            'petitum': [{'tresc': 'uchylenie'}],
            'uzasadnienie': [{'tytul': 'I.', 'tresc': 'X' * 100}],
        }
        problemy = waliduj_brak_placeholderow(draft)
        assert any('PLACEHOLDER' in p for p in problemy)
        assert any('komparycja.oznaczenie_sadu' in p for p in problemy)

    def test_S2_03_placeholder_w_uzasadnieniu_wykryty(self):
        from danaco_draft.draft import waliduj_brak_placeholderow

        draft = {
            'komparycja': {'oznaczenie_sadu': 'SO B-B', 'sygnatura': 'X',
                           'strony': 'Y', 'oznaczenie_pisma': 'APELACJA'},
            'petitum': [{'tresc': 'X'}],
            'uzasadnienie': [
                {'tytul': '[TYTUŁ - RODZAJ PISMA PROCESOWEGO]',
                 'tresc': 'X'},
            ],
        }
        problemy = waliduj_brak_placeholderow(draft)
        assert any('TYTUŁ - RODZAJ PISMA' in p for p in problemy)

    def test_S2_04_zwykly_nawias_kwadratowy_nie_jest_placeholderem(self):
        """Nawias [art. 233 KPC] z opisem nie jest placeholderem (zaczyna się
        od małej litery, nie od WIELKIEJ)."""
        from danaco_draft.draft import waliduj_brak_placeholderow

        draft = {
            'komparycja': {'oznaczenie_sadu': 'SO B-B', 'sygnatura': 'X',
                           'strony': 'Y', 'oznaczenie_pisma': 'APELACJA'},
            'petitum': [{'tresc': 'X'}],
            'uzasadnienie': [
                {'tytul': 'I.',
                 'tresc': 'Por. art. 233 KPC [art. 233 § 1 k.p.c.] dotyczący oceny dowodów.'},
            ],
        }
        problemy = waliduj_brak_placeholderow(draft)
        assert problemy == []


# ─── waliduj_bibliografie_obowiazkowa (draft.py) ─────────────────────────────

class TestBibliografiaDraft:
    """Każde pismo procesowe musi cytować przepis i (zwykle) orzeczenie."""

    def test_S2_05_pismo_z_przepisem_i_orzeczeniem_OK(self):
        from danaco_draft.draft import waliduj_bibliografie_obowiazkowa

        draft = {
            'profil_pisma': 'apelacja',
            'uzasadnienie': [
                {'tytul': 'I.',
                 'tresc': 'Sąd naruszył art. 233 § 1 k.p.c., por. wyrok SN z 1.09.2024 r., I CSK 234/22.'},
            ],
        }
        problemy = waliduj_bibliografie_obowiazkowa(draft)
        assert problemy == [], f"Pismo z cytowaniami nie powinno mieć problemów: {problemy}"

    def test_S2_06_pismo_bez_przepisu_blokowane(self):
        from danaco_draft.draft import waliduj_bibliografie_obowiazkowa

        draft = {
            'profil_pisma': 'apelacja',
            'uzasadnienie': [
                {'tytul': 'I.', 'tresc': 'Pismo bez powołania przepisów. ' * 10},
            ],
        }
        problemy = waliduj_bibliografie_obowiazkowa(draft)
        assert any('BIBLIOGRAFIA_BRAK_PRZEPISU' in p for p in problemy)

    def test_S2_07_pismo_bez_orzeczenia_blokowane_dla_apelacji(self):
        from danaco_draft.draft import waliduj_bibliografie_obowiazkowa

        draft = {
            'profil_pisma': 'apelacja',
            'uzasadnienie': [
                {'tytul': 'I.',
                 'tresc': 'Sąd naruszył art. 233 § 1 k.p.c. ' * 10},
            ],
        }
        problemy = waliduj_bibliografie_obowiazkowa(draft)
        assert any('BIBLIOGRAFIA_BRAK_ORZECZENIA' in p for p in problemy)

    def test_S2_08_oswiadczenie_zwolnione_z_orzecznictwa(self):
        from danaco_draft.draft import waliduj_bibliografie_obowiazkowa

        # Oświadczenie wymaga przepisu, ale NIE wymaga orzecznictwa
        draft = {
            'profil_pisma': 'oswiadczenie',
            'uzasadnienie': [
                {'tytul': 'I.',
                 'tresc': 'Oświadczenie procesowe na podstawie art. 86 § 1 k.p.c.'},
            ],
        }
        problemy = waliduj_bibliografie_obowiazkowa(draft)
        # Brak orzeczenia OK dla oświadczenia
        assert not any('BIBLIOGRAFIA_BRAK_ORZECZENIA' in p for p in problemy)

    def test_S2_09_linia_orzecznicza_zaspakaja_wymog(self):
        from danaco_draft.draft import waliduj_bibliografie_obowiazkowa

        draft = {
            'profil_pisma': 'apelacja',
            'uzasadnienie': [
                {'tytul': 'I.',
                 'tresc': 'Sąd naruszył art. 233 § 1 k.p.c., zob. linia orzecznicza nr 5 Danaco LEX. ' * 5},
            ],
        }
        problemy = waliduj_bibliografie_obowiazkowa(draft)
        assert problemy == []

    def test_S2_10_eksplicytna_bibliografia_pelna_OK(self):
        from danaco_draft.draft import waliduj_bibliografie_obowiazkowa

        draft = {
            'profil_pisma': 'apelacja',
            'uzasadnienie': [{'tytul': 'I.', 'tresc': 'X'}],
            'bibliografia': [
                {'typ': 'PRZEPIS', 'tresc': 'art. 233 KPC'},
                {'typ': 'ORZECZENIE', 'sygnatura': 'I CSK 234/22'},
            ],
        }
        problemy = waliduj_bibliografie_obowiazkowa(draft)
        assert problemy == []


# ─── waliduj_pelna_kotwica_subsumpcji (ratio.py) ─────────────────────────────

class TestKotwicaSubsumpcji:
    """5-elementowa kotwica: norma + (próg) + fakt + dowód + skutek."""

    def test_S2_11_pelna_kotwica_OK(self):
        from danaco_ratio.ratio import waliduj_pelna_kotwica_subsumpcji

        sub = {
            'przedmiot': 'Zarzut z art. 286 § 1 k.k.',
            'norma_prawna': 'art. 286 § 1 k.k.',
            'fakty': 'Oskarżony przelał na konto matki 20 308,57 zł — D-01, k. 14',
            'wynik': 'Brak znamienia oszustwa',
            'zrodla_dokumenty': ['D-01'],
            'skutek': 'wnoszę o uchylenie wyroku w zakresie czynu I',
        }
        problemy = waliduj_pelna_kotwica_subsumpcji([sub])
        assert problemy == [], f"Pełna kotwica nie powinna mieć problemów: {problemy}"

    def test_S2_12_brak_normy_blokuje(self):
        from danaco_ratio.ratio import waliduj_pelna_kotwica_subsumpcji

        sub = {
            'przedmiot': 'Zarzut',
            'norma_prawna': 'odpowiednie przepisy',  # brak art./§
            'fakty': 'X' * 50,
            'zrodla_dokumenty': ['D-01'],
            'skutek': 'wnoszę o uchylenie wyroku w całości',
        }
        problemy = waliduj_pelna_kotwica_subsumpcji([sub])
        assert any('KOTWICA' in p and 'norma' in p for p in problemy)

    def test_S2_13_pojecie_nieostre_wymaga_progu_uznania(self):
        from danaco_ratio.ratio import waliduj_pelna_kotwica_subsumpcji

        sub = {
            'przedmiot': 'Zarzut rażącej obrazy art. 233 KPC',
            'norma_prawna': 'art. 233 § 1 k.p.c.',  # zawiera "rażąc..." pośrednio - nie mamy
            'fakty': 'Sąd dopuścił się rażącego naruszenia oceny dowodów. ' * 2,
            'zrodla_dokumenty': ['D-01'],
            'skutek': 'wnoszę o uchylenie wyroku',
            # brak prog_uznania — ale norma_prawna nie ma "rażąc..." więc OK
        }
        # Test: norma BEZ pojęcia nieostrego — brak progu nie problem
        problemy = waliduj_pelna_kotwica_subsumpcji([sub])
        assert not any('prog_uznania' in p.lower() for p in problemy)

        # A teraz norma ZAWIERAJĄCA pojęcie nieostre
        sub2 = dict(sub)
        sub2['norma_prawna'] = 'art. 233 § 1 k.p.c. — rażące naruszenie oceny dowodów'
        problemy2 = waliduj_pelna_kotwica_subsumpcji([sub2])
        assert any('prog_uznania' in p.lower() or 'kryterium_orzecznicze' in p.lower()
                   for p in problemy2)

    def test_S2_14_skutek_bez_czasownika_performatywnego_blokuje(self):
        from danaco_ratio.ratio import waliduj_pelna_kotwica_subsumpcji

        sub = {
            'przedmiot': 'Zarzut',
            'norma_prawna': 'art. 286 § 1 k.k.',
            'fakty': 'Konkretny fakt z akt opisany szczegółowo. ' * 2,
            'zrodla_dokumenty': ['D-01'],
            'skutek': 'sąd powinien rozważyć możliwość uchylenia',  # brak performatywu
        }
        problemy = waliduj_pelna_kotwica_subsumpcji([sub])
        assert any('czasownik' in p.lower() or 'performatyw' in p.lower() for p in problemy)

    def test_S2_15_brak_dowodu_pinpoint_blokuje(self):
        from danaco_ratio.ratio import waliduj_pelna_kotwica_subsumpcji

        sub = {
            'przedmiot': 'Zarzut',
            'norma_prawna': 'art. 286 § 1 k.k.',
            'fakty': 'Konkretny fakt bez pinpointu do dokumentu. ' * 2,
            # brak zrodla_dokumenty
            # brak D-XX w fakty
            'skutek': 'wnoszę o uchylenie',
        }
        problemy = waliduj_pelna_kotwica_subsumpcji([sub])
        assert any('dowodu' in p.lower() or 'pinpoint' in p.lower() for p in problemy)


# ─── waliduj_argumenty_nieoczywiste (compas.py) ──────────────────────────────

class TestArgumentyNieoczywiste:
    """Wymóg: ≥1 argument z katalogu N-1 do N-7 zidentyfikowany w aktach."""

    def test_S2_16_brak_argumentow_blokuje(self):
        from danaco_compas.compas import waliduj_argumenty_nieoczywiste

        problemy = waliduj_argumenty_nieoczywiste([], rezim='cywilny')
        assert any('ARGUMENTY_NIEOCZYWISTE_BRAK' in p for p in problemy)

    def test_S2_17_force_pomija_brak(self):
        from danaco_compas.compas import waliduj_argumenty_nieoczywiste

        problemy = waliduj_argumenty_nieoczywiste([], rezim='cywilny', force=True)
        assert problemy == []

    def test_S2_18_oswiadczenie_zwolnione(self):
        from danaco_compas.compas import waliduj_argumenty_nieoczywiste

        problemy = waliduj_argumenty_nieoczywiste([], rezim='cywilny',
                                                    profil_pisma='oswiadczenie')
        assert problemy == []

    def test_S2_19_jeden_argument_N1_zaspokaja(self):
        from danaco_compas.compas import waliduj_argumenty_nieoczywiste

        argumenty = [{
            'kategoria': 'N-1',
            'opis': 'Pozwany milczał na trzykrotne wezwania do zapłaty wystosowane '
                    'przez powoda w okresie XX-YY. Brak reakcji wskazuje na dorozumiane '
                    'uznanie roszczenia w rozumieniu art. 65 § 1 KC.',
            'dokumenty_zrodlowe': ['D-03', 'D-04'],
            'uzycie_procesowe': 'Domniemanie faktyczne uznania długu',
        }]
        problemy = waliduj_argumenty_nieoczywiste(argumenty, rezim='cywilny')
        assert problemy == []

    def test_S2_20_zla_kategoria_blokuje(self):
        from danaco_compas.compas import waliduj_argumenty_nieoczywiste

        argumenty = [{
            'kategoria': 'N-99',  # poza katalogiem
            'opis': 'X' * 100,
            'dokumenty_zrodlowe': ['D-01'],
            'uzycie_procesowe': 'Y' * 30,
        }]
        problemy = waliduj_argumenty_nieoczywiste(argumenty, rezim='cywilny')
        assert any("kategoria 'N-99'" in p for p in problemy)

    def test_S2_21_krotki_opis_blokuje(self):
        from danaco_compas.compas import waliduj_argumenty_nieoczywiste

        argumenty = [{
            'kategoria': 'N-2',
            'opis': 'krótki',  # < 50 znaków
            'dokumenty_zrodlowe': ['D-01'],
            'uzycie_procesowe': 'Onus probandi z art. 6 KC',
        }]
        problemy = waliduj_argumenty_nieoczywiste(argumenty, rezim='cywilny')
        assert any('opis musi mieć ≥50 znaków' in p for p in problemy)
