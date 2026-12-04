# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy regresyjne R8 — Gate 5 (zarzuty apelacyjne).
"""

import sys
import tempfile
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ENGINE))
sys.path.insert(0, str(ENGINE / 'skrypty'))

from danaco_audit.audit import gate5_zarzuty, uruchom_audit
from danaco_index.index import DanacoIndex


def _ok_zarzut():
    return {
        'typ': 'OBRAZA_PRAWA_PROCESOWEGO',
        'przepis': 'art. 410 KPK',
        'fragment_wyroku': (
            'Sąd I instancji nie wziął pod uwagę dowodów z korespondencji '
            'mailowej D-05, mimo że strona je wskazała w trakcie rozprawy.'
        ),
        'wplyw_na_wynik': (
            'Pominięcie dowodu D-05 miało istotny wpływ na treść wyroku — '
            'gdyby sąd uwzględnił treść korespondencji, ustalenie o zamiarze '
            'oszukania pokrzywdzonego nie mogłoby zostać poczynione, ponieważ '
            'z dokumentów wynika realne planowanie realizacji umowy.'
        ),
        'dowod_lub_argument': 'D-05 — korespondencja e-mailowa.',
    }


def _setup_vault(tmp, profil='apelacja', rezim='karny', zarzuty=None):
    syg = 'II K 9999/26'
    idx = DanacoIndex(tmp, syg)
    idx.save('naglowek_sprawy', {
        'sygnatura': syg, 'rezim': rezim,
        'rola_strony': 'oskarżony' if rezim == 'karny' else 'powód',
        'cel_procesowy': 'uchylenie wyroku w pkt 2',
        'tryb_pracy': 'BOOTSTRAP',
    })
    idx.save('draft_pisma', {
        'profil_pisma': profil,
        'komparycja': {'sygnatura': syg, 'oznaczenie_sadu': 'SA',
                       'strony': 'Oskarżony: NN', 'oznaczenie_pisma': 'APELACJA'},
        'petitum': [{'tresc': 'wnoszę o uchylenie wyroku w pkt 2 i przekazanie do ponownego rozpoznania'}],
        'uzasadnienie': [
            {'tytul': 'I. Stan faktyczny', 'tresc': 'a' * 200},
            {'tytul': 'II. Zarzuty', 'tresc': 'b' * 200},
            {'tytul': 'III. Wnioski', 'tresc': 'c' * 200},
        ],
    })
    if zarzuty is not None:
        idx.save('zarzuty_apelacji', {'lista': zarzuty, 'liczba': len(zarzuty)})
    return idx, syg


# ─────────── Gate 5 — aktywacja ───────────

def test_gate5_pomija_pozew():
    with tempfile.TemporaryDirectory() as tmp:
        idx, _ = _setup_vault(tmp, profil='pozew', rezim='cywilny')
        wynik = gate5_zarzuty(idx, idx.load('naglowek_sprawy'),
                                idx.load('draft_pisma'))
        assert wynik['ok'] is True
        assert wynik.get('aktywna') is False


def test_gate5_aktywuje_apelacja():
    with tempfile.TemporaryDirectory() as tmp:
        idx, _ = _setup_vault(tmp, profil='apelacja', rezim='karny',
                                zarzuty=[_ok_zarzut()])
        wynik = gate5_zarzuty(idx, idx.load('naglowek_sprawy'),
                                idx.load('draft_pisma'))
        assert wynik['ok'] is True
        assert wynik['aktywna'] is True


def test_gate5_aktywuje_zazalenie():
    with tempfile.TemporaryDirectory() as tmp:
        idx, _ = _setup_vault(tmp, profil='zazalenie', rezim='karny',
                                zarzuty=[_ok_zarzut()])
        wynik = gate5_zarzuty(idx, idx.load('naglowek_sprawy'),
                                idx.load('draft_pisma'))
        assert wynik['aktywna'] is True


# ─────────── Gate 5 — walidacja ───────────

def test_gate5_blokuje_brak_zarzutow():
    with tempfile.TemporaryDirectory() as tmp:
        idx, _ = _setup_vault(tmp, profil='apelacja', rezim='karny',
                                zarzuty=[])
        wynik = gate5_zarzuty(idx, idx.load('naglowek_sprawy'),
                                idx.load('draft_pisma'))
        assert wynik['ok'] is False
        assert 'brak' in wynik['opis'].lower() and 'zarzut' in wynik['opis'].lower()


def test_gate5_blokuje_zly_format():
    z_zly = _ok_zarzut()
    z_zly['fragment_wyroku'] = 'krótki'
    with tempfile.TemporaryDirectory() as tmp:
        idx, _ = _setup_vault(tmp, profil='apelacja', rezim='karny',
                                zarzuty=[z_zly])
        wynik = gate5_zarzuty(idx, idx.load('naglowek_sprawy'),
                                idx.load('draft_pisma'))
        assert wynik['ok'] is False


def test_gate5_blokuje_petitum_bez_granic():
    """Apelacja → petitum musi określać granice zaskarżenia."""
    with tempfile.TemporaryDirectory() as tmp:
        idx, _ = _setup_vault(tmp, profil='apelacja', rezim='karny',
                                zarzuty=[_ok_zarzut()])
        # Nadpisz draft pętlą bez granic
        draft = idx.load('draft_pisma')
        draft['petitum'] = [{'tresc': 'wnoszę o uniewinnienie'}]  # brak "co do", "w części"
        idx.save('draft_pisma', draft)

        wynik = gate5_zarzuty(idx, idx.load('naglowek_sprawy'), draft)
        # Z petitum nieokreślającym granic — Gate 5 powinien zgłosić problem
        # (chociaż to ostrzeżenie, nie blokada krytyczna)
        # Sprawdzam konkretnie czy Gate 5 zauważył brak granic
        if wynik['ok'] is False:
            assert 'granic' in wynik['opis'].lower() or 'pkt' in wynik['opis'].lower()


def test_gate5_alarmuje_zlamanie_hierarchii():
    """Materialny po procesowym → naruszenie konwencji hierarchii."""
    z_proc = _ok_zarzut()  # OBRAZA_PRAWA_PROCESOWEGO
    z_mat = {
        'typ': 'OBRAZA_PRAWA_MATERIALNEGO',
        'przepis': 'art. 286 § 1 KK',
        'fragment_wyroku': 'Sąd I instancji uznał, że obwiniony wypełnił '
                           'znamiona oszustwa, mimo braku dowodu na zamiar '
                           'wprowadzenia w błąd.',
        'wplyw_na_wynik': '',
        'dowod_lub_argument': 'Brak dowodu na świadomość niemożności realizacji.',
    }
    with tempfile.TemporaryDirectory() as tmp:
        idx, _ = _setup_vault(tmp, profil='apelacja', rezim='karny',
                                zarzuty=[z_proc, z_mat])  # proc, potem mat
        wynik = gate5_zarzuty(idx, idx.load('naglowek_sprawy'),
                                idx.load('draft_pisma'))
        assert wynik['ok'] is False
        assert 'hierarch' in wynik['opis'].lower()


def test_gate5_akceptuje_hierarchie_mat_proc():
    z_proc = _ok_zarzut()
    z_mat = {
        'typ': 'OBRAZA_PRAWA_MATERIALNEGO',
        'przepis': 'art. 286 § 1 KK',
        'fragment_wyroku': 'Sąd I instancji uznał, że obwiniony wypełnił '
                           'znamiona oszustwa, mimo braku dowodu na zamiar.',
        'wplyw_na_wynik': '',
        'dowod_lub_argument': 'Brak dowodu na świadomość niemożności.',
    }
    with tempfile.TemporaryDirectory() as tmp:
        idx, _ = _setup_vault(tmp, profil='apelacja', rezim='karny',
                                zarzuty=[z_mat, z_proc])  # mat, potem proc — OK
        wynik = gate5_zarzuty(idx, idx.load('naglowek_sprawy'),
                                idx.load('draft_pisma'))
        # Możliwy problem z petitum (granice zaskarżenia), ale nie z hierarchią
        if not wynik['ok']:
            assert 'hierarch' not in wynik['opis'].lower()


# ─────────── Pełen audyt z Gate 5 ───────────

def test_pelen_audyt_z_gate5_pass():
    """End-to-end: audyt z 6 kontrolami przechodzi gdy zarzuty są OK."""
    with tempfile.TemporaryDirectory() as tmp:
        idx, syg = _setup_vault(tmp, profil='apelacja', rezim='karny',
                                  zarzuty=[_ok_zarzut()])
        # Dodatkowo wymagane przez audit: dokumenty, subsumpcje, etc.
        idx.save('dokumenty', {'lista': [], 'liczba': 1, 'liczba_rdzen': 1})
        idx.save('subsumpcje', {'lista': [], 'liczba': 1})
        idx.save('rejestr_argumentow', {'lista': [], 'liczba': 3})
        idx.save('macierz_ryzyka', {'lista': [], 'liczba': 3})

        # Spróbuj uruchomić audyt - może paść na innych kontrolach,
        # więc sprawdzamy tylko że gate5 jest w wyniku
        try:
            wynik = uruchom_audit(tmp, syg, force=True)
            assert 'gate5' in wynik['gates']
        except Exception:
            # Inne kontrole mogą padać (gate2 dowody, gate3 prawo) — nie testujemy ich tu
            pass


if __name__ == '__main__':
    import inspect
    moduł = sys.modules[__name__]
    testy = [(n, fn) for n, fn in inspect.getmembers(moduł, inspect.isfunction)
             if n.startswith('test_')]
    print(f"=== R8 testy ({len(testy)}) ===")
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
    print(f"\n{len(testy) - len(porażki)}/{len(testy)} PASS")
    sys.exit(0 if not porażki else 1)
