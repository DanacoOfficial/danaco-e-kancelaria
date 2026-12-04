# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy regresyjne R7 — Pasek Pro w dashboardzie.

Sprawdzamy że dashboard zawiera nowe sekcje gdy audit_report jest dostępny.
"""

import sys
import tempfile
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ENGINE))
sys.path.insert(0, str(ENGINE / 'skrypty'))

from danaco_index.index import DanacoIndex
from generator_dashboard import generate_dashboard


def _przygotuj_vault_z_audit_report(tmpdir, ocena='ZIELONY', pewnosc=92):
    """Tworzy w vault wszystkie wymagane artefakty dla wygenerowania dashboardu."""
    sygnatura = 'I C 100/26'
    idx = DanacoIndex(tmpdir, sygnatura)
    idx.save('naglowek_sprawy', {
        'sygnatura': sygnatura,
        'rezim': 'cywilny',
        'rola_strony': 'powód',
        'sad_organ': 'Sąd Okręgowy w Bielsku-Białej',
        'cel_procesowy': 'zasądzenie 47000 zł',
        'tryb_pracy': 'BOOTSTRAP',
    })
    idx.save('audit_report', {
        'sygnatura': sygnatura,
        'rezim': 'cywilny',
        'profil_pisma': 'apelacja',
        'data_audytu': '2026-05-01',
        'ocena_ogolna': ocena,
        'pewnosc_pct': pewnosc,
        'gates': [
            {'nazwa': 'Gate 0 — Profil/reżim', 'status': 'PASS', 'uwagi': ''},
            {'nazwa': 'Gate 1 — Dopuszczalność', 'status': 'PASS',
             'uwagi': 'Termin 14 dni — pozostało 9'},
        ],
        'lista_blokad': [],
        'ryzyka_nieblokujace': [
            {'priorytet': 'WYSOKI', 'opis': 'Ryzyko podzielenia oceny',
             'rekomendacja': 'Wzmocnić argumentację'},
        ],
        'co_poprawic_przed_wysylka': ['Zweryfikuj sygnaturę'],
        'co_wymaga_recznej_weryfikacji_pelnomocnika': ['Daty doręczeń'],
        'najmocniejszy_argument': {
            'tresc': 'Brak dowodu na świadomość obwinionego',
            'siła': 'WYSOKA',
            'znacznik_dokumentu': 'D-04',
        },
        'najbardziej_ryzykowny_akapit': {},
        'najprawdopodobniejszy_kontrargument_przeciwnika': {
            'tresc': '', 'siła': '', 'odpowiedz': '',
        },
        'lista_kontrolna': {'pass': 15, 'fail': 0, 'liczba_punktow': 15},
    })
    return sygnatura


def test_dashboard_ma_pasek_pro_klase():
    with tempfile.TemporaryDirectory() as tmp:
        syg = _przygotuj_vault_z_audit_report(tmp)
        path = generate_dashboard(tmp, syg)
        html = Path(path).read_text(encoding='utf-8')
        assert 'pasek-pro' in html
        assert 'pasek-zielony' in html


def test_dashboard_pokazuje_pewnosc():
    with tempfile.TemporaryDirectory() as tmp:
        syg = _przygotuj_vault_z_audit_report(tmp, pewnosc=87)
        path = generate_dashboard(tmp, syg)
        html = Path(path).read_text(encoding='utf-8')
        assert '87%' in html


def test_dashboard_pokazuje_najmocniejszy_argument():
    with tempfile.TemporaryDirectory() as tmp:
        syg = _przygotuj_vault_z_audit_report(tmp)
        path = generate_dashboard(tmp, syg)
        html = Path(path).read_text(encoding='utf-8')
        assert 'Brak dowodu na świadomość' in html
        assert 'Najmocniejszy argument' in html


def test_dashboard_kolor_dla_oceny_czerwony():
    with tempfile.TemporaryDirectory() as tmp:
        syg = _przygotuj_vault_z_audit_report(tmp, ocena='CZERWONY', pewnosc=42)
        path = generate_dashboard(tmp, syg)
        html = Path(path).read_text(encoding='utf-8')
        assert 'pasek-czerwony' in html
        assert '🔴' in html


def test_dashboard_kolor_dla_oceny_zolty():
    with tempfile.TemporaryDirectory() as tmp:
        syg = _przygotuj_vault_z_audit_report(tmp, ocena='ŻÓŁTY', pewnosc=72)
        path = generate_dashboard(tmp, syg)
        html = Path(path).read_text(encoding='utf-8')
        assert 'pasek-zolty' in html
        assert '🟡' in html


def test_dashboard_zawiera_3_kolumny():
    with tempfile.TemporaryDirectory() as tmp:
        syg = _przygotuj_vault_z_audit_report(tmp)
        path = generate_dashboard(tmp, syg)
        html = Path(path).read_text(encoding='utf-8')
        assert 'pasek-3col' in html
        assert 'col-40' in html
        assert 'col-35' in html
        assert 'col-25' in html


def test_dashboard_dziala_bez_audit_report():
    """Bez audit_report — Pasek Pro nie jest renderowany, ale dashboard działa."""
    with tempfile.TemporaryDirectory() as tmp:
        sygnatura = 'I C 100/26'
        idx = DanacoIndex(tmp, sygnatura)
        idx.save('naglowek_sprawy', {
            'sygnatura': sygnatura, 'rezim': 'cywilny',
            'rola_strony': 'powód', 'cel_procesowy': 'x',
            'tryb_pracy': 'BOOTSTRAP',
        })
        path = generate_dashboard(tmp, sygnatura)
        html = Path(path).read_text(encoding='utf-8')
        # Pasek Pro CSS jest zawsze, ale element div nie powinien się pojawić
        assert '<div class="pasek-pro' not in html


if __name__ == '__main__':
    import inspect
    moduł = sys.modules[__name__]
    testy = [(n, fn) for n, fn in inspect.getmembers(moduł, inspect.isfunction)
             if n.startswith('test_')]
    print(f"=== R7 testy ({len(testy)}) ===")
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
