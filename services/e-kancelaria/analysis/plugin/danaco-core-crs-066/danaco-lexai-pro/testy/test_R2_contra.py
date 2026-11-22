# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy regresyjne R2 — DanacoContra (czerwony zespół).
"""

import sys
import tempfile
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ENGINE))
sys.path.insert(0, str(ENGINE / 'skrypty'))

from danaco_contra.contra import (
    WYMIARY_ATAKU,
    DOZWOLONE_SILY,
    MIN_KONTRARGUMENTOW_PER_SUBSUMPCJA,
    ContraError,
    waliduj_kontrargument,
    waliduj_macierz_kontrargumentow,
    szkielet_kontrargumentow,
    uruchom_contra,
)
from danaco_index.index import DanacoIndex


# ─────────── Testy katalogu wymiarów ───────────

def test_szesc_wymiarow_ataku():
    assert len(WYMIARY_ATAKU) == 6
    for wymiar in ('PREMISA', 'INFERENCJA', 'KONKLUZJA',
                    'KONTRPRZYKLAD', 'KONTRORZECZ', 'RELEWANTNOSC'):
        assert wymiar in WYMIARY_ATAKU


def test_cztery_poziomy_sily():
    assert DOZWOLONE_SILY == {'NISKA', 'ŚREDNIA', 'WYSOKA', 'KRYTYCZNA'}


# ─────────── Testy walidacji pojedynczego kontrargumentu ───────────

def _ok_kontra():
    return {
        'subsumpcja_id': 1,
        'wymiar': 'PREMISA',
        'kontrargument': 'Sąd I instancji oparł ustalenie głównie na zeznaniach '
                         'pokrzywdzonego mimo niespójności z dokumentacją mailową — '
                         'premisa faktyczna jest słabo udowodniona.',
        'sila': 'WYSOKA',
        'odpowiedz_taktyczna': 'Wskazać konkretne fragmenty protokołu rozprawy '
                                 'plus treść korespondencji D-05.',
    }


def test_kontra_poprawna():
    assert waliduj_kontrargument(_ok_kontra(), 1) == []


def test_kontra_brak_wymiaru():
    k = _ok_kontra()
    k.pop('wymiar')
    problemy = waliduj_kontrargument(k, 1)
    assert any('wymiar' in p.lower() for p in problemy)


def test_kontra_zly_wymiar():
    k = _ok_kontra()
    k['wymiar'] = 'NIEISTNIEJACY'
    problemy = waliduj_kontrargument(k, 1)
    assert any('niedozwolony' in p.lower() for p in problemy)


def test_kontra_brak_sily():
    k = _ok_kontra()
    k.pop('sila')
    problemy = waliduj_kontrargument(k, 1)
    assert any('sila' in p.lower() or 'siła' in p.lower() for p in problemy)


def test_kontra_kontrargument_za_krotki():
    k = _ok_kontra()
    k['kontrargument'] = 'krótkie'
    problemy = waliduj_kontrargument(k, 1)
    assert any('kontrargument' in p.lower() and 'krótk' in p.lower()
                for p in problemy)


def test_kontra_odpowiedz_za_krotka():
    k = _ok_kontra()
    k['odpowiedz_taktyczna'] = 'mało'
    problemy = waliduj_kontrargument(k, 1)
    assert any('odpow' in p.lower() for p in problemy)


# ─────────── Testy walidacji macierzy ───────────

def _macierz_3_subsumpcje():
    """Generuje 6 kontrargumentów (po 2 na 3 subsumpcje), z ≥1 WYSOKA."""
    out = []
    for sid in (1, 2, 3):
        k1 = _ok_kontra()
        k1['subsumpcja_id'] = sid
        k1['kontrargument'] = (f'Kontrargument PREMISA dla subsumpcji {sid} — '
                                f'argumentacja sądu wymaga weryfikacji w warstwie '
                                f'faktów i wnioskowania.')
        out.append(k1)

        k2 = _ok_kontra()
        k2['subsumpcja_id'] = sid
        k2['wymiar'] = 'INFERENCJA'
        k2['sila'] = 'ŚREDNIA' if sid != 1 else 'WYSOKA'
        k2['kontrargument'] = (f'Kontrargument INFERENCJA dla subsumpcji {sid} — '
                                f'wnioskowanie ma luki logiczne wymagające analizy.')
        out.append(k2)
    return out


def test_macierz_pelna_pass():
    macierz = _macierz_3_subsumpcje()
    problemy = waliduj_macierz_kontrargumentow(macierz, 3)
    assert problemy == [], f"Oczekiwano OK, otrzymano: {problemy}"


def test_macierz_pusta_blokuje():
    problemy = waliduj_macierz_kontrargumentow([], 3)
    assert any('brak' in p.lower() for p in problemy)


def test_macierz_za_malo_per_subsumpcja():
    # Tylko 1 kontra na subsumpcji 1
    macierz = [_ok_kontra()]
    problemy = waliduj_macierz_kontrargumentow(macierz, 1)
    assert any('subsumpcja' in p.lower() and 'wymagane' in p.lower()
                for p in problemy)


def test_macierz_brak_silnego():
    """Wszystkie kontry ŚREDNIE → brak WYSOKA → problem."""
    macierz = _macierz_3_subsumpcje()
    for k in macierz:
        k['sila'] = 'ŚREDNIA'
    problemy = waliduj_macierz_kontrargumentow(macierz, 3)
    assert any('wysok' in p.lower() and 'mocny' in p.lower()
                for p in problemy)


# ─────────── Testy generatora szkieletu ───────────

def test_szkielet_zwraca_2_kontry():
    sub = {'id': 1, 'norma_prawna': 'art. 286 § 1 KK', 'przedmiot': 'oszustwo'}
    sz = szkielet_kontrargumentow(sub, ile=2)
    assert len(sz) == 2
    for k in sz:
        assert k['subsumpcja_id'] == 1
        assert 'wymiar' in k
        assert 'sila' in k


def test_szkielet_4_wymiary():
    """Rozszerzona generacja szkieletu — 4 wymiary."""
    sub = {'id': 1, 'norma_prawna': 'art. 410 KPK', 'przedmiot': 'pomijanie dowodów'}
    sz = szkielet_kontrargumentow(sub, ile=4)
    assert len(sz) == 4
    wymiary_uzyte = {k['wymiar'] for k in sz}
    assert 'PREMISA' in wymiary_uzyte
    assert 'INFERENCJA' in wymiary_uzyte


# ─────────── Testy uruchom_contra ───────────

def _setup_vault_z_subsumpcjami(tmp, n=2):
    syg = 'II K 9999/26'
    idx = DanacoIndex(tmp, syg)
    idx.save('naglowek_sprawy', {
        'sygnatura': syg, 'rezim': 'karny',
        'rola_strony': 'oskarżony', 'cel_procesowy': 'uchylenie',
        'tryb_pracy': 'BOOTSTRAP',
    })
    idx.save('subsumpcje', [
        {'id': i, 'norma_prawna': f'art. {200+i} KPK',
         'przedmiot': f'subsumpcja #{i}'}
        for i in range(1, n+1)
    ])
    return idx, syg


def test_uruchom_contra_bez_subsumpcji_blokuje():
    with tempfile.TemporaryDirectory() as tmp:
        idx = DanacoIndex(tmp, 'I C 100/26')
        idx.save('naglowek_sprawy', {'sygnatura': 'I C 100/26', 'rezim': 'cywilny',
                                      'rola_strony': 'powód', 'cel_procesowy': 'x',
                                      'tryb_pracy': 'BOOTSTRAP'})
        try:
            uruchom_contra(tmp, 'I C 100/26')
            assert False, "Powinno rzucić — brak subsumpcji"
        except ContraError as e:
            assert 'subsumpcji' in str(e).lower()


def test_uruchom_contra_pusta_macierz_blokuje():
    with tempfile.TemporaryDirectory() as tmp:
        idx, syg = _setup_vault_z_subsumpcjami(tmp, n=2)
        try:
            uruchom_contra(tmp, syg, kontrargumenty=[])
            assert False, "Powinno rzucić — pusta macierz"
        except ContraError as e:
            assert 'brak' in str(e).lower() or 'kontr' in str(e).lower()


def test_uruchom_contra_z_macierza_pelna_ok():
    with tempfile.TemporaryDirectory() as tmp:
        idx, syg = _setup_vault_z_subsumpcjami(tmp, n=3)
        macierz = _macierz_3_subsumpcje()
        wynik = uruchom_contra(tmp, syg, kontrargumenty=macierz)
        assert wynik['ok'] is True
        assert wynik['liczba_kontrargumentow'] == 6
        assert wynik['liczba_silnych'] >= 1


def test_uruchom_contra_zapisuje_w_vault():
    with tempfile.TemporaryDirectory() as tmp:
        idx, syg = _setup_vault_z_subsumpcjami(tmp, n=3)
        macierz = _macierz_3_subsumpcje()
        uruchom_contra(tmp, syg, kontrargumenty=macierz)

        zapisane = idx.load('kontrargumenty')
        assert isinstance(zapisane, dict)
        assert zapisane.get('liczba') == 6
        assert 'stat_per_wymiar' in zapisane


def test_uruchom_contra_autogeneruj():
    """autogeneruj=True tworzy szkielet gdy brak danych."""
    with tempfile.TemporaryDirectory() as tmp:
        idx, syg = _setup_vault_z_subsumpcjami(tmp, n=2)
        # Pierwszy raz: szkielet ma puste kontrargumenty,
        # więc walidacja będzie padać — chyba że force.
        try:
            uruchom_contra(tmp, syg, autogeneruj=True, force=True)
        except ContraError:
            pass
        # Po autogeneruj powinny być kontry zapisane (nawet jeśli błędy)
        zapisane = idx.load('kontrargumenty')
        assert zapisane is not None
        assert len((zapisane or {}).get('lista', [])) >= 4


# ─────────── Testy integracji z R5 (raport) ───────────

def test_raport_audytowy_zawiera_kontrargument_gdy_jest():
    """Po R2 raport audytu ma wypełnione pole 'najprawdopodobniejszy_kontrargument'."""
    from danaco_audit.raport import _kontrargument_z_contra

    vault = {
        'kontrargumenty': {
            'lista': [
                {'wymiar': 'PREMISA', 'sila': 'WYSOKA',
                 'kontrargument': 'Mocny kontrargument',
                 'odpowiedz_taktyczna': 'Skuteczna odpowiedź'},
            ],
            'liczba': 1,
        },
    }
    info = _kontrargument_z_contra(vault)
    assert info['siła'] == 'WYSOKA'
    assert 'Mocny' in info['tresc']


def test_raport_pusty_kontrargument_bez_contra():
    """Bez R2 — pusty kontrargument."""
    from danaco_audit.raport import _kontrargument_z_contra
    info = _kontrargument_z_contra({})
    assert info['tresc'] == ''


if __name__ == '__main__':
    import inspect
    moduł = sys.modules[__name__]
    testy = [(n, fn) for n, fn in inspect.getmembers(moduł, inspect.isfunction)
             if n.startswith('test_')]
    print(f"=== R2 testy ({len(testy)}) ===")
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
