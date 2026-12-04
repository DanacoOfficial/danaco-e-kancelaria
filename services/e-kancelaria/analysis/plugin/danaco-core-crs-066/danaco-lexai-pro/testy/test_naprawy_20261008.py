# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy regresyjne napraw z 08.10.2026 (audyt AI-01…AI-17 i przegląd historii wtyczki).

Bez bazy LEX: nawigator dostaje atrapę klienta MCP (`KlientAtrapa`), która odpowiada
jak proxy lex-baza-prawa albo zgłasza LexNiedostepny od wskazanego wywołania.
"""
import json
import os
import subprocess
import sys
from pathlib import Path

import pytest

KATALOG_MODULOW = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(KATALOG_MODULOW))
sys.path.insert(0, str(KATALOG_MODULOW / 'skrypty'))

import danaco_lex.navigator as nawigator_mod  # noqa: E402
from danaco_audit.audit import gate3_prawo  # noqa: E402
from danaco_audit.walidatory_lex import (  # noqa: E402
    waliduj_lex_trace, waliduj_orzecznictwo, waliduj_przepisy, waliduj_sygnatury_tekstu)
from danaco_index.index import DanacoIndex, VaultUszkodzony  # noqa: E402
from danaco_lex.navigator import LexNavigator, LexNiedostepny  # noqa: E402

ISTNIEJACE_SYGNATURY = {'III CZP 57/04', 'II CSK 100/20'}
ISTNIEJACE_ARTYKULY = {('KC', '471'), ('KC', '1'), ('KPC', '233'), ('KK', '286')}


@pytest.fixture(autouse=True)
def bez_regeneracji(monkeypatch):
    monkeypatch.setenv('DANACO_NO_REGEN', '1')


class KlientAtrapa:
    """Atrapa _KlientMcp: baza z kilkoma rekordami; awaria od wywołania numer `awaria_od`."""

    def __init__(self, awaria_od=None, awaria_narzedzi=None):
        self.wywolania = []
        self.awaria_od = awaria_od
        self.awaria_narzedzi = awaria_narzedzi

    def narzedzie(self, nazwa, **arg):
        self.wywolania.append((nazwa, arg))
        if self.awaria_od is not None and len(self.wywolania) >= self.awaria_od:
            if self.awaria_narzedzi is None or nazwa in self.awaria_narzedzi:
                raise LexNiedostepny('połączenie zerwane (atrapa)')
        if nazwa == 'lex_artykul':
            if (arg.get('akt', '').upper(), str(arg.get('numer'))) in ISTNIEJACE_ARTYKULY:
                return {'tekst': f"Treść art. {arg['numer']} {arg['akt']} — syntetyczna.", 'cytat': 'art.'}
            return {}
        if nazwa == 'lex_orzecznictwo':
            syg = arg.get('sygnatura', '')
            return {'sygnatura': syg, 'sad': 'SN'} if syg in ISTNIEJACE_SYGNATURY else {'blad': 'brak'}
        if nazwa in ('lex_szukaj_z_parametrami', 'lex_szukaj'):
            return {'trafienia': {}, 'scalone': []}
        if nazwa == 'lex_wiernosc_cytatu':
            return {'status': 'WIERNY'}
        return {}


class IdxAtrapa:
    def __init__(self, dane):
        self.dane = dane

    def load(self, nazwa):
        return self.dane.get(nazwa)

    def load_lex_trace(self):
        return self.dane.get('_trace', [])


@pytest.fixture
def podmien_nawigator(monkeypatch):
    """Gate 3 tworzy własny LexNavigator — podstawiamy wersję z atrapą klienta."""
    def _podmien(klient):
        monkeypatch.setattr(nawigator_mod, 'LexNavigator', lambda *a, **k: LexNavigator(klient=klient))
    return _podmien


# ─── AI-01: przerwana weryfikacja nie przechodzi Gate 3 ─────────────────────

def test_ai01_awaria_po_statusie_blokuje_sygnature():
    nav = LexNavigator(klient=KlientAtrapa(awaria_od=2))
    idx = IdxAtrapa({'wzmocnienia': {'lista': [{'typ': 'orzeczenie', 'sygnatura': 'III CZP 57/04'}]}})
    problemy = waliduj_orzecznictwo(idx, nav)
    assert [p['kod'] for p in problemy] == ['NIEZWERYFIKOWANE']
    assert problemy[0]['severity'] == 'BLOK'


def test_ai01_awaria_przy_kolejnej_normie_blokuje():
    nav = LexNavigator(klient=KlientAtrapa(awaria_od=3))
    idx = IdxAtrapa({'subsumpcje': {'lista': [{'norma_prawna': 'art. 471 k.c.'},
                                              {'norma_prawna': 'art. 233 k.p.c.'}]}})
    problemy = waliduj_przepisy(idx, nav)
    assert [(p['kod'], p['severity']) for p in problemy] == [('NIEZWERYFIKOWANE', 'BLOK')]


def test_ai01_gate3_po_awarii_w_trakcie_nie_jest_ok(tmp_path, podmien_nawigator):
    podmien_nawigator(KlientAtrapa(awaria_od=2, awaria_narzedzi={'lex_orzecznictwo'}))
    idx = DanacoIndex(str(tmp_path), 'I C 1/26')
    idx.save('subsumpcje', {'lista': [{'norma_prawna': 'art. 471 k.c.'}]})
    idx.save('wzmocnienia', {'lista': [{'typ': 'orzeczenie', 'sygnatura': 'III CZP 57/04'}]})
    wynik = gate3_prawo(idx)
    assert wynik['ok'] is False
    assert 'NIEZWERYFIKOWANE' in wynik['opis']
    assert not any('DEGRADED' in o for o in wynik.get('ostrzezenia', []))


def test_ai01_gate3_z_dzialajaca_baza_ok(tmp_path, podmien_nawigator):
    podmien_nawigator(KlientAtrapa())
    idx = DanacoIndex(str(tmp_path), 'I C 1/26')
    idx.save('subsumpcje', {'lista': [{'norma_prawna': 'art. 471 k.c.'}]})
    idx.save('wzmocnienia', {'lista': [{'typ': 'orzeczenie', 'sygnatura': 'III CZP 57/04'}]})
    assert gate3_prawo(idx)['ok'] is True


def test_ai01_artykul_z_fraza_nie_znaleziono_w_tresci_istnieje():
    class Klient(KlientAtrapa):
        def narzedzie(self, nazwa, **arg):
            if nazwa == 'lex_artykul':
                return {'tekst': 'Jeżeli dłużnika nie znaleziono pod adresem, wierzyciel może ...'}
            return super().narzedzie(nazwa, **arg)
    nav = LexNavigator(klient=Klient())
    idx = IdxAtrapa({'subsumpcje': {'lista': [{'norma_prawna': 'art. 471 k.c.'}]}})
    assert waliduj_przepisy(idx, nav) == []


# ─── AI-02: audyt scalonego wyniku obejmuje cytowania z treści pisma ────────

def _wynik(uzasadnienie, rulings=None, sprawa=None, legal='art. 471 k.c.'):
    return {
        'sprawa': sprawa or {'sygnatura': None},
        'findings': [{'number': '1', 'legalBasis': legal, 'description': 'Opis.'}],
        'action': {'title': 'Pozew', 'description': 'd'}, 'layers': [], 'rulings': rulings or [],
        'pismo': {'petitum': 'Wnoszę o zasądzenie kwoty 1000 zł.', 'uzasadnienie': uzasadnienie},
    }


def test_ai02_cytowania_tylko_w_pismie_sa_sprawdzane(tmp_path, podmien_nawigator):
    import ekancelaria_etapy as e
    klient = KlientAtrapa()
    podmien_nawigator(klient)
    wynik = _wynik('Zgodnie z art. 999999 k.c. oraz wyrokiem SN z dnia 1.01.2026 r., I CSK 999999/26, '
                   'roszczenie jest zasadne.')
    raport = e.audyt_wyniku(str(tmp_path), 'EK ABCDEF12/26', wynik, navigator=LexNavigator(klient=klient))
    assert raport['ok'] is False
    assert 'I CSK 999999/26' in raport['sygnatury_spoza_bazy']
    assert 'NORMA_NOT_FOUND' in raport['gate3']['opis']
    assert '[NOT_FOUND]' not in raport['gate3']['opis']
    assert any('[NOT_FOUND]' in o and 'I CSK 999999/26' in o for o in raport['gate3']['ostrzezenia'])


@pytest.mark.parametrize('sygnatura', ['I CSK 999999/26', 'II GSK 9999/25', 'I ACa 9999/25', 'II SA/Wa 9999/25'])
def test_sygnatura_spoza_bazy_sn_nsa_sa_wsa_nie_blokuje(tmp_path, podmien_nawigator, sygnatura):
    import ekancelaria_etapy as e
    klient = KlientAtrapa()
    podmien_nawigator(klient)
    wynik = _wynik(f'Zgodnie z art. 471 k.c. i orzeczeniem {sygnatura} roszczenie jest zasadne.',
                   rulings=[{'signature': 'III CZP 9999/25', 'court': 'SN'}])
    raport = e.audyt_wyniku(str(tmp_path), 'EK ABCDEF12/26', wynik, navigator=LexNavigator(klient=klient))
    assert raport['ok'] is True, raport
    assert raport['gate3']['ok'] is True
    ostrzezenia = ' '.join(raport['gate3'].get('ostrzezenia', []))
    assert sygnatura in ostrzezenia and 'III CZP 9999/25' in ostrzezenia
    assert raport['sygnatury_spoza_bazy'] == sorted([sygnatura, 'III CZP 9999/25'])
    assert e.stan(str(tmp_path))['sprawy'][0]['audit_zgodnosc'] is True


def test_ai02_sygnatura_sprawy_i_postepowania_nie_blokuja(tmp_path, podmien_nawigator):
    import ekancelaria_etapy as e
    klient = KlientAtrapa()
    podmien_nawigator(klient)
    wynik = _wynik('Wyrokiem Sądu Rejonowego, sygn. akt I C 500/25, oddalono powództwo; zob. II CSK 100/20.',
                   sprawa={'sygnatura': 'I Ca 10/26'})
    wynik['pismo']['petitum'] = 'Sygn. akt: I Ca 10/26. Wnoszę o zmianę wyroku.'
    raport = e.audyt_wyniku(str(tmp_path), 'EK ABCDEF12/26', wynik, navigator=LexNavigator(klient=klient))
    assert raport['ok'] is True, raport
    assert any('SYGNATURA_POZA_BAZA' in o for o in raport['gate3'].get('ostrzezenia', []))
    sprawdzane = [a.get('sygnatura') for _, a in klient.wywolania if _ == 'lex_orzecznictwo']
    assert 'I Ca 10/26' not in sprawdzane


def test_ai08_audyt_wyniku_zapisuje_blokady_aktywne(tmp_path, podmien_nawigator):
    import ekancelaria_etapy as e
    klient = KlientAtrapa()
    podmien_nawigator(klient)
    e.audyt_wyniku(str(tmp_path), 'EK ABCDEF12/26', _wynik('Por. art. 999999 k.c. oraz I CSK 999999/26.'),
                   navigator=LexNavigator(klient=klient))
    stan = e.stan(str(tmp_path))['sprawy'][0]
    assert stan['audit_zgodnosc'] is False
    assert stan['audit_blokady'] == 1


# ─── Hedging: całe wyrazy, bez ustawowego „chyba że” ───────────────────────

def test_hedging_bez_falszywych_trafien():
    import ekancelaria_etapy as e
    assert e.hedging_w_tekscie('Dłużnik odpowiada, chyba że szkoda nastąpiła wskutek okoliczności, '
                               'za które nie odpowiada; uprawdopodobnienie roszczenia i zapewnienie '
                               'wykonania orzeczenia.') == []
    assert e.hedging_w_tekscie('Roszczenie jest chyba zasadne, prawdopodobnie w całości.') == \
        ['prawdopodobnie', 'chyba']


# ─── AI-04: trace dopasowuje konkretne źródło i udane pobranie ─────────────

def test_ai04_trace_niezwiazany_i_nieudany_zglasza_ostrzezenia():
    trace = [
        {'metoda': 'pokaz_artykul', 'args': 'KC:1', 'wynik_summary': 'ARTYKUL_NOT_FOUND'},
        {'metoda': 'znajdz_orzeczenia_dla_przepisu', 'args': 'art. 1 k.p.', 'wynik_summary': 'BRAK'},
        {'metoda': 'pokaz_artykul', 'args': 'KC:5', 'wynik_summary': 'OK:120 znaków'},
    ]
    idx = IdxAtrapa({'draft_pisma': {'uzasadnienie': 'Na podstawie art. 999999 k.c., zob. I CSK 999999/26.'}})
    kody = sorted(p['kod'] for p in waliduj_lex_trace(idx, type('N', (), {'trace': trace})()))
    assert kody == ['BRAK_TRACE_LEX', 'BRAK_TRACE_PRZEPIS']


def test_ai04_trace_z_udanym_pobraniem_bez_ostrzezen():
    trace = [
        {'metoda': 'pokaz_artykul', 'args': 'KC:471', 'wynik_summary': 'OK:300 znaków'},
        {'metoda': 'wzmocnij.orzeczenie', 'args': 'III CZP 57/04', 'wynik_summary': 'SN - teza'},
    ]
    idx = IdxAtrapa({'draft_pisma': {'uzasadnienie': [{'tytul': 'I', 'tresc': 'Art. 471 k.c.; III CZP 57/04.'}]}})
    assert waliduj_lex_trace(idx, type('N', (), {'trace': trace})()) == []


def test_ai04_wyszukanie_zapisuje_sygnatury_w_trace():
    class Klient(KlientAtrapa):
        def narzedzie(self, nazwa, **arg):
            if nazwa == 'lex_szukaj':
                return {'scalone': [{'id': 7, 'sygnatura': 'II CSK 100/20', 'status': 'obowiązujące'}]}
            return super().narzedzie(nazwa, **arg)
    nav = LexNavigator(klient=Klient())
    nav.znajdz_orzeczenia_dla_przepisu('art. 471 k.c.')
    assert nav.trace_zawiera('znajdz_orzeczenia.orzeczenie', 'II CSK 100/20')


def test_ai01_brak_przypisu_nie_przerywa_wyszukiwania():
    class Klient(KlientAtrapa):
        def narzedzie(self, nazwa, **arg):
            if nazwa == 'lex_szukaj':
                return {'scalone': [{'id': 8, 'sygnatura': 'II CSK 100/20', 'teza': None, 'przypis': None}]}
            return super().narzedzie(nazwa, **arg)
    assert LexNavigator(klient=Klient()).znajdz_orzeczenia_dla_przepisu('art. 471 k.c.') == ['lex:8']


# ─── AI-07: uszkodzony vault nie jest nadpisywany ──────────────────────────

def test_ai07_uszkodzony_vault_wstrzymuje_zapis(tmp_path):
    idx = DanacoIndex(str(tmp_path), 'I C 7/26')
    idx.save('dokumenty', {'lista': [{'doc_id': 'D-01'}]})
    idx.vault_path.write_text('{"dokumenty": [', encoding='utf-8')
    with pytest.raises(VaultUszkodzony):
        idx.save('audit_wynik', {'ostateczna_zgodnosc': True})
    assert idx.vault_path.read_text(encoding='utf-8') == '{"dokumenty": ['
    assert not list(idx.vault_path.parent.glob('*.tmp'))


# ─── AI-09: zmiana pisma unieważnia wcześniejszy audyt ─────────────────────

def test_ai09_nowy_draft_uniewaznia_audyt(tmp_path):
    from workflow import detect_etap
    idx = DanacoIndex(str(tmp_path), 'I C 9/26')
    idx.save('naglowek_sprawy', {'sygnatura': 'I C 9/26'})
    idx.save('draft_pisma', {'petitum': ['A']})
    idx.save('audit_wynik', {'ostateczna_zgodnosc': True})
    idx.save('_meta_etap', {'etap': 'AUDIT_OK → GOTOWE'})
    assert detect_etap(idx.load_all()) == 'AUDIT_OK'
    idx.save('draft_pisma', {'petitum': ['A']})
    assert detect_etap(idx.load_all()) == 'AUDIT_OK'
    idx.save('draft_pisma', {'petitum': ['B']})
    stan = idx.load_all()
    assert detect_etap(stan) == 'DRAFT_OK'
    assert stan['audit_wynik']['uniewazniony_przez'] == 'draft_pisma'
    assert stan['etap'].startswith('AUDYT_NIEAKTUALNY')
    idx.save('audit_wynik', {'ostateczna_zgodnosc': True})
    assert detect_etap(idx.load_all()) == 'AUDIT_OK'


# ─── Bez szablonów DOCX: jedyną drogą pliku pisma jest generator PDF (decyzja właściciela 08.10.2026) ───

def test_wtyczka_bez_szablonow_i_sciezki_docx_pisma():
    import danaco_draft.draft as modul_draft
    wtyczka = KATALOG_MODULOW.parent
    assert sorted(str(p.relative_to(wtyczka)) for p in wtyczka.rglob('*.docx')) == []
    assert sorted(str(p.relative_to(wtyczka)) for p in wtyczka.rglob('*.dotx')) == []
    assert not (KATALOG_MODULOW / 'danaco_draft' / 'docx_bridge.py').exists()
    assert not (wtyczka / 'danaco-tools' / 'danaco-docx').exists()
    assert not hasattr(modul_draft, '_generuj_docx')
    wynik = subprocess.run([sys.executable, str(KATALOG_MODULOW / 'danaco_draft' / 'draft.py'), '--help'],
                           capture_output=True, text=True, timeout=60)
    assert wynik.returncode == 0 and '--generuj-docx' not in wynik.stdout
    zrodlo = (KATALOG_MODULOW / 'skrypty' / 'generowanie_docx.py').read_text(encoding='utf-8')
    assert 'def generuj_pismo' not in zrodlo and 'choices=["mapa", "karta"]' in zrodlo


# ─── AI-11: komendy CLI Mowy i Egzekucji ───────────────────────────────────

def _cli(skrypt, *argumenty):
    env = {**os.environ, 'DANACO_NO_REGEN': '1'}
    return subprocess.run([sys.executable, str(KATALOG_MODULOW / skrypt), *argumenty],
                          capture_output=True, text=True, env=env, timeout=60)


@pytest.mark.parametrize('skrypt,argumenty,komponent', [
    ('danaco_mowa/mowa.py', [], 'mowa_pakiet'),
    ('danaco_egzekucja/egzekucja.py', ['--tryb', 'wniosek_komornik', '--kwota', '100'], 'egzekucja_wniosek_komornik'),
    ('danaco_egzekucja/egzekucja.py', ['--tryb', 'skarga_767', '--czynnosc', 'zajęcie rachunku',
                                       '--naruszenie', 'art. 829 KPC'], 'egzekucja_skarga_767'),
])
def test_ai11_komendy_cli(tmp_path, skrypt, argumenty, komponent):
    idx = DanacoIndex(str(tmp_path), 'I C 11/26')
    idx.save('naglowek_sprawy', {'sygnatura': 'I C 11/26', 'rezim': 'cywilny', 'rola_strony': 'powód',
                                 'cel_procesowy': 'zasądzenie'})
    idx.save('subsumpcje', {'lista': [{'norma_prawna': 'art. 471 k.c.', 'wynik': 'Pozwany odpowiada.'}]})
    wynik = _cli(skrypt, '--root', str(tmp_path), '--sygnatura', 'I C 11/26', *argumenty)
    assert wynik.returncode == 0, wynik.stderr
    assert idx.load(komponent)


def test_ai11_skarga_bez_czynnosci_kontrolowany_blad(tmp_path):
    idx = DanacoIndex(str(tmp_path), 'I C 11/26')
    idx.save('naglowek_sprawy', {'sygnatura': 'I C 11/26'})
    wynik = _cli('danaco_egzekucja/egzekucja.py', '--root', str(tmp_path), '--sygnatura', 'I C 11/26',
                 '--tryb', 'skarga_767')
    assert wynik.returncode == 2 and '--czynnosc' in wynik.stderr


# ─── AI-12: rejestry w natywnym formacie ───────────────────────────────────

def test_ai12_snapshot_i_are_czytaja_natywne_rejestry():
    from rejestr_argumentow import Argument, ArgumentRegister
    from rejestr_dokumentow import Document, DocumentLedger
    from stan_sprawy import build_snapshot
    from walidator_are import validate_register
    reg = ArgumentRegister()
    reg.add(Argument(ar_id='AR-001', tresc='Argument', zrodlo='akta', doc_id='D-01', sila='hard',
                     funkcja='główny', do_pisma='TAK'))
    ledger = DocumentLedger()
    ledger.add(Document(dl_id='DL-001', nazwa='Umowa', typ='główny'))
    snapshot = build_snapshot({}, reg.to_dict(), ledger.to_dict())
    assert len(snapshot['rejestr_argumentow']) == 1 and len(snapshot['dokumenty']) == 1
    are = validate_register(reg.to_dict())
    assert are['total'] == 1 and are['violations']
    with pytest.raises(ValueError):
        build_snapshot({}, {'inne': []}, [])


# ─── AI-13: Contra sprawdza identyfikatory i pokrycie subsumpcji ───────────

def test_ai13_contra_obce_id_i_brak_pokrycia():
    from danaco_contra.contra import waliduj_macierz_kontrargumentow
    kontra = {'wymiar': 'PREMISA', 'sila': 'WYSOKA', 'subsumpcja_id': 999,
              'kontrargument': 'Kontrargument wystarczająco długi do walidacji pojedynczej.',
              'odpowiedz_taktyczna': 'Odpowiedź taktyczna wystarczająco długa do walidacji.'}
    problemy = waliduj_macierz_kontrargumentow([kontra, dict(kontra)], 3,
                                               [{'id': 1}, {'id': 2}, {'id': 3}])
    assert sum('nie wskazuje żadnej subsumpcji' in p for p in problemy) == 2
    assert sum('tylko 0 kontrargumentów' in p for p in problemy) == 3


# ─── AI-14 / AI-15: Intake i regeneracja mapy akt ──────────────────────────

def test_ai14_pusty_plik_wymaga_weryfikacji(tmp_path):
    from danaco_intake.intake import przygotuj_dokument
    plik = tmp_path / 'pusty.txt'
    plik.write_text('   \n', encoding='utf-8')
    rekord = przygotuj_dokument(plik, doc_id="D-01")
    assert rekord['_intake']['wymaga_recznej_weryfikacji'] is True
    assert rekord['_intake']['fakty_wyekstrahowane'] is False


def test_ai15_mapa_akt_z_lista_faktow(tmp_path):
    from danaco_index.regenerator import _generuj_mape_akt_md
    syg = '4084-4.Ds.229.2026'
    idx = DanacoIndex(str(tmp_path), syg)
    idx.save('dokumenty', {'lista': [{'doc_id': 'D-01', 'nazwa': 'Umowa', 'rola': 'RDZEŃ',
                                      'kluczowe_fakty': ['Strony zawarły umowę.', 'Termin minął.']}]})
    assert _generuj_mape_akt_md(str(tmp_path), syg) is True
    assert 'Strony zawarły umowę.; Termin minął.' in (idx.danaco_path / 'MAPA_AKT.md').read_text(encoding='utf-8')


# ─── AI-16: brak ścieżki rekonstrukcji ─────────────────────────────────────

def test_ai16_brak_sciezki_trafia_do_eliminacji():
    from wzmacnianie import compile_architecture
    issue = {'issue_id': 'A1', 'issue_label': 'Argument', 'processual_strength': 'hard'}
    rec = {'issue_id': 'A1', 'reconstructed': True, 'primary_path': None, 'final_role': 'pominąć',
           'argumenty_wzmocnione': False, 'block_reason': 'Brak ścieżki rekonstrukcji'}
    wynik = json.dumps(compile_architecture([issue], [rec]), ensure_ascii=False, default=str)
    assert 'Brak ścieżki rekonstrukcji' in wynik


# ─── AI-17: rola „pełnomocnik” po normalizacji ─────────────────────────────

def test_ai17_naglowek_waliduje_sie_dwukrotnie():
    from danaco_brief.brief import waliduj_naglowek
    naglowek = {'sygnatura': 'I C 17/26', 'rezim': 'cywilny', 'rola_strony': 'pelnomocnik',
                'cel_procesowy': 'Zasądzenie kwoty 10 000 zł z odsetkami od pozwanego',
                'tryb_pracy': 'BOOTSTRAP'}
    assert waliduj_naglowek(naglowek) == []
    assert waliduj_naglowek(naglowek) == []
    assert naglowek['rola_strony'] == 'pełnomocnik'


# ─── stan(): katalog sprawy bez sygnatury w nagłówku ───────────────────────

def test_stan_czyta_vault_z_katalogu(tmp_path):
    import ekancelaria_etapy as e
    idx = DanacoIndex(str(tmp_path), 'EK ABCDEF12/26')
    idx.save('naglowek_sprawy', {'zrodlo': 'bez sygnatury'})
    idx.save('dokumenty', {'lista': [{'doc_id': 'D-01'}]})
    (tmp_path / 'Danaco_LexAI_Pro_X').mkdir()
    (tmp_path / 'Danaco_LexAI_Pro_X' / 'stan_sprawy.json').write_text('{', encoding='utf-8')
    sprawy = e.stan(str(tmp_path))['sprawy']
    dobra = [s for s in sprawy if 'etapy' in s][0]
    assert dobra['etapy']['compas'] is True and dobra['etap'] == 'COMPAS_OK'
    assert any('blad' in s for s in sprawy)


def test_hedging_tylko_calymi_wyrazami_w_draft_i_audycie():
    """Ustawowe „chyba że” (art. 471 k.c.), „zapewnienie” i „uprawdopodobnienie” blokowały pismo jako hedging
    (dopasowanie podciągu) w DanacoDraft i w Gate 4 DanacoAudit."""
    from danaco_draft.draft import wykryj_hedging
    ustawowe = ("Dłużnik obowiązany jest do naprawienia szkody, chyba że niewykonanie jest następstwem okoliczności, "
                "za które nie ponosi odpowiedzialności. Wniosek o zapewnienie dowodu i uprawdopodobnienie roszczenia.")
    assert wykryj_hedging(ustawowe) == []
    assert wykryj_hedging("Powód chyba nie wykazał szkody; być może, że termin minął.") == ["być może", "chyba"]
    assert wykryj_hedging("Możliwe, że roszczenie przedawniło się.") == ["możliwe że"]


def test_danaco_styl_frazy_blok_calymi_wyrazami():
    """DanacoStyl liczył „uprawdopodobnienie” jako „prawdopodobnie” i „chyba że” jako „chyba” (BLOK);
    pięć takich wystąpień dawało blokadę KRYTYCZNĄ audytu niezależnie od rygoru."""
    from danaco_styl.styl import waliduj_styl_sn
    ustawowe = "Uprawdopodobnienie roszczenia, chyba że dłużnik wykaże inaczej; zapewnienie dowodu. " * 3
    assert [p['fraza'] for p in waliduj_styl_sn(ustawowe, ['BLOK'])] == []
    assert sorted({p['fraza'] for p in waliduj_styl_sn("Powód chyba nie wykazał szkody, prawdopodobnie z braku dowodów.", ['BLOK'])}) \
        == ["chyba", "prawdopodobnie"]
