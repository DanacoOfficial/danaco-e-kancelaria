"""
Testy regresyjne R1 — profile ról stron procesowych per reżim.

6 reżimów × walidacja ról + pisma per reżim = pokrycie głównej macierzy.
"""

import sys
from pathlib import Path

SILNIK = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SILNIK))

from danaco_wspolne.role_stron import (
    ROLE_PER_REZIM,
    PROFIL_DOZWOLONY_W_REZIMACH,
    naglowki_dla_rezimu,
    dozwolone_role_aktywne,
    dozwolone_role_pasywne,
    klasyfikuj_role,
    czy_rola_aktywna,
    czy_rola_pasywna,
    waliduj_role_w_rezimie,
    waliduj_profil_w_rezimie,
    regex_strony_pasywnej_dla_rezimu,
)


# ─────────── Testy nagłówków ───────────

def test_naglowki_cywilny():
    naglowki = naglowki_dla_rezimu('cywilny')
    assert naglowki == {'aktywna': 'POWÓD', 'pasywna': 'POZWANY'}


def test_naglowki_karny():
    naglowki = naglowki_dla_rezimu('karny')
    assert naglowki == {'aktywna': 'OSKARŻYCIEL', 'pasywna': 'OSKARŻONY'}


def test_naglowki_administracyjny():
    naglowki = naglowki_dla_rezimu('administracyjny')
    assert naglowki == {'aktywna': 'SKARŻĄCY', 'pasywna': 'ORGAN'}


def test_naglowki_podatkowy():
    naglowki = naglowki_dla_rezimu('podatkowy')
    assert naglowki == {'aktywna': 'PODATNIK', 'pasywna': 'ORGAN PODATKOWY'}


def test_naglowki_pracowniczy():
    naglowki = naglowki_dla_rezimu('pracowniczy')
    assert naglowki == {'aktywna': 'PRACOWNIK', 'pasywna': 'PRACODAWCA'}


def test_naglowki_ubezpieczeniowy():
    naglowki = naglowki_dla_rezimu('ubezpieczeniowy')
    assert naglowki == {'aktywna': 'ODWOŁUJĄCY', 'pasywna': 'ORGAN RENTOWY'}


def test_naglowki_unknown_fallback_cywilny():
    """Dla nieznanego reżimu — fallback do cywilnych."""
    naglowki = naglowki_dla_rezimu('nieznany_rezim')
    assert naglowki == {'aktywna': 'POWÓD', 'pasywna': 'POZWANY'}


# ─────────── Testy klasyfikacji ───────────

def test_klasyfikuj_powod_cywilny_aktywna():
    assert klasyfikuj_role('powód', 'cywilny') == 'aktywna'


def test_klasyfikuj_pozwany_cywilny_pasywna():
    assert klasyfikuj_role('pozwany', 'cywilny') == 'pasywna'


def test_klasyfikuj_oskarzony_karny_pasywna():
    assert klasyfikuj_role('oskarżony', 'karny') == 'pasywna'


def test_klasyfikuj_oskarzyciel_subsydiarny_karny():
    assert klasyfikuj_role('oskarżyciel_subsydiarny', 'karny') == 'aktywna'


def test_klasyfikuj_skarzacy_administracyjny():
    assert klasyfikuj_role('skarżący', 'administracyjny') == 'aktywna'


def test_klasyfikuj_organ_administracyjny():
    assert klasyfikuj_role('organ', 'administracyjny') == 'pasywna'


def test_klasyfikuj_podatnik_podatkowy():
    assert klasyfikuj_role('podatnik', 'podatkowy') == 'aktywna'


def test_klasyfikuj_organ_podatkowy_podatkowy():
    assert klasyfikuj_role('organ_podatkowy', 'podatkowy') == 'pasywna'


def test_klasyfikuj_pracownik_pracowniczy():
    assert klasyfikuj_role('pracownik', 'pracowniczy') == 'aktywna'


def test_klasyfikuj_pracodawca_pracowniczy():
    assert klasyfikuj_role('pracodawca', 'pracowniczy') == 'pasywna'


def test_klasyfikuj_zus_ubezpieczeniowy():
    assert klasyfikuj_role('zus', 'ubezpieczeniowy') == 'pasywna'


def test_klasyfikuj_obronca_karny_pomocnicza():
    assert klasyfikuj_role('obrońca', 'karny') == 'pomocnicza'


def test_klasyfikuj_pelnomocnik_cywilny_pomocnicza():
    assert klasyfikuj_role('pełnomocnik', 'cywilny') == 'pomocnicza'


# ─────────── Testy normalizacji wejścia ───────────

def test_normalizacja_case():
    """Wielkość liter nie powinna mieć znaczenia."""
    assert klasyfikuj_role('OSKARŻONY', 'karny') == 'pasywna'
    assert klasyfikuj_role('Powód', 'cywilny') == 'aktywna'


def test_normalizacja_diakrytyki():
    """Brak diakrytyków też powinien być akceptowany."""
    assert klasyfikuj_role('oskarzony', 'karny') == 'pasywna'
    assert klasyfikuj_role('powod', 'cywilny') == 'aktywna'


def test_normalizacja_spacje_vs_underscore():
    assert klasyfikuj_role('oskarżyciel subsydiarny', 'karny') == 'aktywna'
    assert klasyfikuj_role('oskarżyciel_subsydiarny', 'karny') == 'aktywna'


# ─────────── Testy cross-reżim (rola+reżim niespójne) ───────────

def test_oskarzony_w_cywilnym_zle():
    assert klasyfikuj_role('oskarżony', 'cywilny') == 'nieznana'
    msg = waliduj_role_w_rezimie('oskarżony', 'cywilny')
    assert msg is not None
    assert 'cywilny' in msg


def test_powod_w_karnym_zle():
    """Cywilna rola w karnym — niedopuszczalna."""
    assert klasyfikuj_role('powód', 'karny') == 'nieznana'
    msg = waliduj_role_w_rezimie('powód', 'karny')
    assert msg is not None


def test_skarzacy_w_cywilnym_zle():
    """Administracyjna rola w cywilnym."""
    assert klasyfikuj_role('skarżący', 'cywilny') == 'nieznana'


def test_podatnik_w_karnym_zle():
    assert klasyfikuj_role('podatnik', 'karny') == 'nieznana'


def test_pracownik_w_pracowniczy_ok():
    assert klasyfikuj_role('pracownik', 'pracowniczy') == 'aktywna'


# ─────────── Testy profili w reżimach ───────────

def test_skarga_wsa_tylko_admin_podatkowy():
    assert waliduj_profil_w_rezimie('skarga_wsa', 'administracyjny') is None
    assert waliduj_profil_w_rezimie('skarga_wsa', 'podatkowy') is None
    assert waliduj_profil_w_rezimie('skarga_wsa', 'cywilny') is not None
    assert waliduj_profil_w_rezimie('skarga_wsa', 'karny') is not None


def test_subsydiarny_akt_oskarzenia_tylko_karny():
    assert waliduj_profil_w_rezimie('subsydiarny_akt_oskarzenia', 'karny') is None
    assert waliduj_profil_w_rezimie('subsydiarny_akt_oskarzenia', 'cywilny') is not None


def test_apelacja_uniwersalna():
    """Apelacja występuje we wszystkich reżimach poza podatkowym."""
    for rez in ('cywilny', 'karny', 'administracyjny', 'pracowniczy', 'ubezpieczeniowy'):
        assert waliduj_profil_w_rezimie('apelacja', rez) is None, (
            f"Apelacja powinna być dopuszczalna w {rez}"
        )


def test_pozew_tylko_cywilny_pracowniczy():
    assert waliduj_profil_w_rezimie('pozew', 'cywilny') is None
    assert waliduj_profil_w_rezimie('pozew', 'pracowniczy') is None
    assert waliduj_profil_w_rezimie('pozew', 'karny') is not None
    assert waliduj_profil_w_rezimie('pozew', 'administracyjny') is not None


# ─────────── Testy regex strony pasywnej ───────────

import re

def test_regex_karny_lapie_oskarzony():
    pattern = regex_strony_pasywnej_dla_rezimu('karny')
    assert re.search(pattern + r':\s*([^,;\n]+)',
                     'Oskarżony: Jan Kowalski',
                     re.IGNORECASE)


def test_regex_karny_lapie_obwiniony():
    pattern = regex_strony_pasywnej_dla_rezimu('karny')
    m = re.search(pattern + r':\s*([^,;\n]+)',
                  'Obwiniony: Anna Nowak',
                  re.IGNORECASE)
    assert m
    assert m.group(1).strip() == 'Anna Nowak'


def test_regex_administracyjny_lapie_organ():
    pattern = regex_strony_pasywnej_dla_rezimu('administracyjny')
    m = re.search(pattern + r':\s*([^,;\n]+)',
                  'Organ: Wojewoda Śląski',
                  re.IGNORECASE)
    assert m
    assert 'Wojewoda' in m.group(1)


def test_regex_podatkowy_lapie_organ_podatkowy():
    pattern = regex_strony_pasywnej_dla_rezimu('podatkowy')
    m = re.search(pattern + r':\s*([^,;\n]+)',
                  'Organ podatkowy: Naczelnik US Cieszyn',
                  re.IGNORECASE)
    assert m
    assert 'Cieszyn' in m.group(1)


# ─────────── Testy integracji z DanacoBrief ───────────

def test_brief_wykrywa_niespojnosc_oskarzony_cywilny():
    """Brief musi zgłosić problem przy niespójności rezim+rola."""
    sys.path.insert(0, str(SILNIK / 'skrypty'))
    from danaco_brief.brief import waliduj_naglowek
    naglowek = {
        'sygnatura': 'I C 1059/25',
        'rezim': 'cywilny',
        'rola_strony': 'oskarżony',  # NIESPÓJNE
        'cel_procesowy': 'uchylenie wyroku w punkcie 2',
        'tryb_pracy': 'BOOTSTRAP',
    }
    problemy = waliduj_naglowek(naglowek)
    # Wszystkie wymagane pola obecne, więc problem powinien dotyczyć tylko
    # niespójności roli z reżimem (lub samej roli — Brief najpierw walidatuje
    # listę globalną; "oskarżony" jest na niej, ale potem cross-validation
    # powinien się odpalić).
    # Problem: globalna lista DOZWOLONE_ROLE może akceptować 'oskarżony',
    # ale cross-walidacja R1 powinna go odrzucić.
    blad_o_roli_lub_rezimie = any(
        ('rola' in p.lower() or 'reżim' in p.lower() or 'oskarż' in p.lower())
        for p in problemy
    )
    assert blad_o_roli_lub_rezimie, (
        f"Brief powinien zgłosić niespójność oskarżony+cywilny. "
        f"Problemy: {problemy}"
    )


def test_brief_akceptuje_oskarzony_karny():
    """Spójna kombinacja przechodzi."""
    sys.path.insert(0, str(SILNIK / 'skrypty'))
    from danaco_brief.brief import waliduj_naglowek
    naglowek = {
        'sygnatura': 'II K 1329/24',
        'rezim': 'karny',
        'rola_strony': 'oskarżony',
        'cel_procesowy': 'uniewinnienie od zarzutu z art. 286 § 1 KK',
        'tryb_pracy': 'BOOTSTRAP',
    }
    problemy = waliduj_naglowek(naglowek)
    assert not any('rola' in p.lower() and 'rezim' in p.lower() for p in problemy), (
        f"Brief nie powinien zgłaszać niespójności dla oskarżony+karny. "
        f"Problemy: {problemy}"
    )


# ─────────── Testy integracji z DanacoAudit Gate 0 ───────────

def test_gate0_blokuje_skarga_wsa_w_cywilnym():
    sys.path.insert(0, str(SILNIK / 'skrypty'))
    from danaco_audit.audit import gate0_rezim
    naglowek = {'rezim': 'cywilny', 'rola_strony': 'powód'}
    draft = {'profil_pisma': 'skarga_wsa'}
    wynik = gate0_rezim(naglowek, draft)
    assert wynik['ok'] is False
    assert 'cywilny' in wynik['opis']


def test_gate0_blokuje_oskarzony_w_cywilnym():
    """Profil pasuje do reżimu, ale rola nie."""
    sys.path.insert(0, str(SILNIK / 'skrypty'))
    from danaco_audit.audit import gate0_rezim
    naglowek = {'rezim': 'cywilny', 'rola_strony': 'oskarżony'}
    draft = {'profil_pisma': 'apelacja'}  # apelacja jest OK w cywilnym
    wynik = gate0_rezim(naglowek, draft)
    assert wynik['ok'] is False
    assert 'oskarż' in wynik['opis'].lower() or 'rola' in wynik['opis'].lower()


def test_gate0_przepuszcza_apelacja_karna_oskarzony():
    sys.path.insert(0, str(SILNIK / 'skrypty'))
    from danaco_audit.audit import gate0_rezim
    naglowek = {'rezim': 'karny', 'rola_strony': 'oskarżony'}
    draft = {'profil_pisma': 'apelacja'}
    wynik = gate0_rezim(naglowek, draft)
    assert wynik['ok'] is True


def test_gate0_przepuszcza_skarga_wsa_administracyjna():
    sys.path.insert(0, str(SILNIK / 'skrypty'))
    from danaco_audit.audit import gate0_rezim
    naglowek = {'rezim': 'administracyjny', 'rola_strony': 'skarżący'}
    draft = {'profil_pisma': 'skarga_wsa'}
    wynik = gate0_rezim(naglowek, draft)
    assert wynik['ok'] is True


# ─────────── Testy integracji z DocxBridge mapuj_vault ───────────

def test_docx_bridge_dodaje_role_z_rezimu():
    sys.path.insert(0, str(SILNIK))
    from danaco_draft.docx_bridge import mapuj_vault_na_schemat_docx

    vault = {
        'naglowek_sprawy': {
            'sygnatura': 'II K 1329/24',
            'rezim': 'karny',
            'rola_strony': 'oskarżony',
            'sad_organ': 'Sąd Apelacyjny w Katowicach, II Wydz. Karny',
            'strona_przeciwna': 'Oskarżyciel: Prokurator Rejonowy w Cieszynie',
        },
        'draft_pisma': {
            'profil_pisma': 'apelacja',
            'komparycja': {
                'sygnatura': 'II K 1329/24',
                'oznaczenie_sadu': 'Sąd Apelacyjny w Katowicach',
                'strony': 'Oskarżony: Jan Kowalski, Oskarżyciel: Prokurator',
                'oznaczenie_pisma': 'APELACJA',
            },
            'petitum': [{'tresc': 'wnoszę o uniewinnienie'}],
            'uzasadnienie': [{'tytul': 'I', 'tresc': 'okoliczności'}],
        },
    }
    dane = mapuj_vault_na_schemat_docx(vault)
    assert dane['rezim'] == 'karny'
    assert dane['role'] == {'aktywna': 'OSKARŻYCIEL', 'pasywna': 'OSKARŻONY'}


def test_docx_bridge_role_z_administracyjnego():
    sys.path.insert(0, str(SILNIK))
    from danaco_draft.docx_bridge import mapuj_vault_na_schemat_docx

    vault = {
        'naglowek_sprawy': {
            'sygnatura': 'III SA/Gl 100/24',
            'rezim': 'administracyjny',
            'rola_strony': 'skarżący',
            'sad_organ': 'Wojewódzki Sąd Administracyjny w Gliwicach',
            'strona_przeciwna': 'Organ: Wojewoda Śląski',
        },
        'draft_pisma': {
            'profil_pisma': 'skarga_wsa',
            'komparycja': {
                'sygnatura': 'III SA/Gl 100/24',
                'oznaczenie_sadu': 'WSA Gliwice',
                'strony': 'Skarżący: Anna Kowalska; Organ: Wojewoda Śląski',
                'oznaczenie_pisma': 'SKARGA',
            },
            'petitum': [{'tresc': 'uchylenie zaskarżonej decyzji'}],
            'uzasadnienie': [{'tytul': 'I', 'tresc': 'okoliczności'}],
        },
    }
    dane = mapuj_vault_na_schemat_docx(vault)
    assert dane['rezim'] == 'administracyjny'
    assert dane['role'] == {'aktywna': 'SKARŻĄCY', 'pasywna': 'ORGAN'}
    # Sprawdź, że strona przeciwna została poprawnie sparsowana
    assert 'Wojewoda' in dane['pozwany']['imie_nazwisko']


def test_docx_bridge_fallback_cywilny_dla_braku_rezimu():
    """Vault bez pola rezim — fallback do cywilnego."""
    sys.path.insert(0, str(SILNIK))
    from danaco_draft.docx_bridge import mapuj_vault_na_schemat_docx

    vault = {
        'naglowek_sprawy': {
            'sygnatura': 'I C 100/24',
            # brak `rezim`
        },
        'draft_pisma': {
            'profil_pisma': 'pozew',
            'komparycja': {'sygnatura': 'I C 100/24'},
            'petitum': [{'tresc': 'zasądzić'}],
            'uzasadnienie': [{'tytul': 'I', 'tresc': 'okoliczności'}],
        },
    }
    dane = mapuj_vault_na_schemat_docx(vault)
    assert dane['rezim'] == 'cywilny'
    assert dane['role']['aktywna'] == 'POWÓD'
    assert dane['role']['pasywna'] == 'POZWANY'


if __name__ == '__main__':
    import inspect
    moduł = sys.modules[__name__]
    testy = [(n, fn) for n, fn in inspect.getmembers(moduł, inspect.isfunction)
             if n.startswith('test_')]
    print(f"=== R1 testy regresyjne ({len(testy)}) ===")
    porażki = []
    for nazwa, fn in testy:
        try:
            fn()
            print(f"  ✓ {nazwa}")
        except AssertionError as e:
            porażki.append((nazwa, str(e)))
            print(f"  ✗ {nazwa}: {e}")
        except Exception as e:
            porażki.append((nazwa, f"BŁĄD: {type(e).__name__}: {e}"))
            print(f"  ✗ {nazwa}: BŁĄD {type(e).__name__}: {e}")
    print(f"\n{len(testy) - len(porażki)}/{len(testy)} PASS")
    sys.exit(0 if not porażki else 1)
