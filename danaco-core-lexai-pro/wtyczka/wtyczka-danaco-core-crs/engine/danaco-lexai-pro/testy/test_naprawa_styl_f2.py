# -*- coding: utf-8 -*-
"""
Testy naprawcze FALA 2 — klaster STYL (audyt wierności prawniczej).

Pokrywa ustalenia:
  W-jezyk-6    — hedging mierzony jako POSTAWA niepewności, nie zamknięta lista
                 napisów: (a) parafrazy spoza listy są wykrywane (rodzina wzorców),
                 (b) fraza zakazana w CYTACIE (cudzysłów) nie daje fałszywego alarmu.
  W-sekwencja-7 — metadana równoległości zgodna z kanonem: Diagnostyka ‖ Dekonstruktor
                 (DanacoProof), Contra ‖ Strateg (DanacoTrigger).
"""
from danaco_styl import styl_api
from danaco_styl import styl
from danaco_styl.diagnostyka_jezykowa_rozszerzona import (
    DiagnostykaJezykowaRozszerzona,
    RygorPisma,
)
from danaco_agenci import rejestr_agentow as RA


# ─── W-jezyk-6: hedging jako postawa (parafrazy spoza listy) ──────────────────

def test_hedging_parafraza_spoza_listy_wykryta():
    """Hedging wyrażony parafrazą (nie jednym z ~11 dosłownych zwrotów) jest łapany.

    Kanon: zakaz dotyczy POSTAWY niepewności, nie konkretnego ciągu znaków.
    """
    tekst = ('Nie sposób wykluczyć, że pozwany działał w złej wierze. '
             'Istnieje pewne prawdopodobieństwo naruszenia obowiązków. '
             'Zgromadzony materiał zdaje się wskazywać na winę.')
    d = styl_api.diagnozuj(tekst, 'rygor')
    # Żaden z dosłownych ZWROTY_HEDGING nie występuje, a mimo to hedging > 0.
    assert d['liczba_hedging'] >= 3, 'parafrazy postawy niepewności muszą być wykryte'
    assert len(d['znaleziska_hedging_postawa']) >= 3
    etykiety = {z['etykieta'] for z in d['znaleziska_hedging_postawa']}
    assert 'hedging_przez_negacje_wykluczenia' in etykiety
    assert 'hedging_przez_prawdopodobienstwo' in etykiety
    assert 'hedging_przez_zdaje_sie' in etykiety


def test_hedging_parafraza_powoduje_naruszenie_w_sn():
    """Na ścieżce SN (max_hedging=0) parafraza postawy = FAIL, nie cichy pass."""
    tekst = 'Trudno jednoznacznie przesądzić, czy roszczenie jest zasadne.'
    d = styl_api.diagnozuj(tekst, 'sciezka_sn')
    assert d['status'] == 'FAIL'
    assert any('HEDGING' in n for n in d['naruszenia'])


def test_naruszenie_hedging_nazywa_postawe():
    """Komunikat naruszenia odróżnia parafrazy postawy od trafień napisowych."""
    tekst = 'Można przypuszczać, że tak. Nie jest wykluczone inne rozstrzygnięcie.'
    d = styl_api.diagnozuj(tekst, 'sciezka_sn')
    naruszenie_hedging = [n for n in d['naruszenia'] if 'HEDGING' in n]
    assert naruszenie_hedging
    assert 'parafraz' in naruszenie_hedging[0]


# ─── W-jezyk-6: świadomość cytatu (cudzysłów) — brak fałszywego alarmu ────────

def test_fraza_zakazana_w_cytacie_nie_alarmuje_diagnostyka():
    """'wydaje się' / 'nie ulega wątpliwości' w cytacie z orzeczenia nie jest hedgingiem autora."""
    tekst = (u'Sąd Najwyższy wskazał: „wydaje się, że roszczenie jest zasadne, '
             u'a okoliczność ta nie ulega wątpliwości”. Strona powodowa stanowczo '
             u'podziela tę ocenę i wnosi o zasądzenie świadczenia.')
    d = styl_api.diagnozuj(tekst, 'rygor')
    assert d['liczba_hedging'] == 0, 'hedging w cytacie nie może być karany jako postawa autora'
    assert d['liczba_formul_oslabiajacych'] == 0


def test_fraza_zakazana_poza_cytatem_nadal_alarmuje():
    """Kontrola: ta sama fraza POZA cytatem nadal jest wykrywana (maskowanie nie głuszy linterа)."""
    tekst = u'Wydaje się, że roszczenie jest zasadne.'
    d = styl_api.diagnozuj(tekst, 'rygor')
    assert d['liczba_hedging'] >= 1


def test_styl_sn_maskuje_cytaty():
    """styl.waliduj_styl_sn: fraza zakazana w cudzysłowie nie generuje problemu."""
    w_cytacie = styl.waliduj_styl_sn(u'Sąd orzekł: „wydaje się, że tak”.')
    poza_cytatem = styl.waliduj_styl_sn(u'Wydaje się, że tak.')
    assert len(w_cytacie) == 0
    assert len(poza_cytatem) >= 1


def test_maskowanie_zachowuje_dlugosc_i_pozycje():
    """Maskowanie cytatu zachowuje długość tekstu (pozycje poza cytatem stabilne)."""
    from danaco_styl.diagnostyka_jezykowa_rozszerzona import _maskuj_cytaty
    tekst = u'A „cytat z hedgingiem wydaje się” B'
    masko = _maskuj_cytaty(tekst)
    assert len(masko) == len(tekst)
    assert u'wydaje się' not in masko.lower()
    assert masko.startswith('A ') and masko.rstrip().endswith('B')


# ─── W-jezyk-6: inwersja formuł kategorycznych w warstwie substring (styl.py) ─

def test_formuly_kategoryczne_wykrywane_w_warstwie_substring():
    """Inwersja domknięta: 'oczywistym jest', 'bezsprzecznie', 'kategorycznie'…
    są wykrywane przez warstwę substring (styl.waliduj_styl_sn), nie przepuszczane.

    Kanon (Legal Style zasada 3): formuły kategoryczne sygnalizują NACISK zamiast
    argumentu — osłabiają pozycję strony, więc warstwa zwroty_zakazane je karze.
    """
    tekst = (u'Oczywistym jest, że roszczenie jest zasadne. Bezsprzecznie i '
             u'jednoznacznie. Nie ulega wątpliwości. Kategorycznie.')
    problemy = styl.waliduj_styl_sn(tekst)
    kat = {p['kategoria'] for p in problemy}
    assert 'formuly_kategoryczne' in kat, \
        'formuły kategoryczne muszą być wykrywane przez warstwę substring'
    trafienia = [p for p in problemy if p['kategoria'] == 'formuly_kategoryczne']
    assert len(trafienia) >= 4
    # Severity OSTRZ (osłabiające, nie twardy BLOK jak hedging) + sensowny zamiennik.
    assert all(p['severity'] == 'OSTRZ' for p in trafienia)
    assert all(p['zamiennik'] for p in trafienia)


def test_formuly_kategoryczne_w_cytacie_nie_alarmuja_w_styl_sn():
    """W-jezyk-6: formuła kategoryczna w cudzysłowie to cytat z orzeczenia,
    nie postawa autora — maskowanie cytatów chroni przed fałszywym alarmem."""
    w_cytacie = styl.waliduj_styl_sn(
        u'Sąd Najwyższy wskazał: „oczywistym jest, że roszczenie jest zasadne”.')
    poza_cytatem = styl.waliduj_styl_sn(
        u'Oczywistym jest, że roszczenie jest zasadne.')
    assert not any(p['kategoria'] == 'formuly_kategoryczne' for p in w_cytacie)
    assert any(p['kategoria'] == 'formuly_kategoryczne' for p in poza_cytatem)


def test_formuly_kategoryczne_w_liscie_kontrolnej_8pkt():
    """Punkt 4 listy 8pkt (brak formuł zakazanych) reaguje na formuły kategoryczne."""
    pismo = {'uzasadnienie': [{'tytul': 'I.', 'tresc': (
        u'Oczywistym jest, że pozwany ponosi odpowiedzialność. Bezsprzecznie '
        u'i jednoznacznie naruszył obowiązki. Kategorycznie nie ulega wątpliwości.')}]}
    raport = styl.waliduj_lista_kontrolna_8pkt(pismo)
    assert any(p['punkt'] == 4 for p in raport['problemy']), \
        'formuły kategoryczne muszą obniżyć Punkt 4 (brak formuł zakazanych)'


# ─── W-sekwencja-7: metadana równoległości zgodna z kanonem ───────────────────

def test_diagnostyka_rownolegla_z_dekonstruktorem():
    """Kanon §3.2: Analityk akt (Diagnostyka) ‖ Dekonstruktor (DanacoProof), NIE Contra."""
    assert RA.agent('DanacoDiagnostic')['rownolegly_z'] == 'DanacoProof'


def test_contra_rownolegla_ze_strategiem():
    """Kanon §3.5: Adwersarz (Contra) jest rolą równoległą Stratega (DanacoTrigger)."""
    assert RA.agent('DanacoContra')['rownolegly_z'] == 'DanacoTrigger'
    assert RA.agent('DanacoTrigger')['rownolegly_z'] == 'DanacoContra'


def test_para_rownolegla_jest_symetryczna_i_nie_myli_sekwencji():
    """Pary równoległe nie wskazują na ogniwa odległe sekwencyjnie (spójność opisu)."""
    diag = RA.agent('DanacoDiagnostic')['rownolegly_z']
    # Diagnostyka NIE jest już parowana z Contra (która biegnie wiele ogniw dalej).
    assert diag != 'DanacoContra'
