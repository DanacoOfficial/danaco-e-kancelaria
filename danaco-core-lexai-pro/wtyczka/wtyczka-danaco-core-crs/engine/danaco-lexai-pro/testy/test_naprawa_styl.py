# -*- coding: utf-8 -*-
"""
Testy naprawcze klastra STYL — jakość językowa (audyt wierności prawniczej).

Pokrywa ustalenia:
  W-jezyk-3  — most argumentacyjny wymaga aktu SUBSUMPCJI (nie sąsiedztwa słów);
               przeskok przez subsumpcję jest wykrywany.
  W-jezyk-4  — INWERSJA odwrócona: formuły kategoryczne/osłabiające NIE są
               liczone jako wzmocnienie, są karane.
  W-jezyk-5  — matryca potoczne->prawnicze i 5-poziomowa skala jakości egzekwowane
               w kodzie (nie tylko proza .md).
  W-bramki-4 — status głębi (most/gęstość) eksponowany jako samodzielny wynik
               (status_glebi), który Gate 6 może skonsumować.
"""
from danaco_styl import styl_api
from danaco_styl.diagnostyka_jezykowa_rozszerzona import (
    DiagnostykaJezykowaRozszerzona,
    RygorPisma,
    PROGI_PER_RYGOR,
)


# ─── W-jezyk-4: odwrócenie inwersji ──────────────────────────────────────────

def test_formuly_kategoryczne_nie_sa_wzmocnieniem():
    """'oczywistym jest', 'bezsprzecznie' itp. NIE liczą się jako introductores fortes."""
    tekst = ('Oczywistym jest, że roszczenie jest zasadne. Bezsprzecznie i '
             'jednoznacznie. Nie ulega wątpliwości. Kategorycznie.')
    d = styl_api.diagnozuj(tekst, 'rygor')
    assert d['liczba_introductores_fortes'] == 0, \
        'formuły kategoryczne nie mogą być liczone jako wzmocnienie'
    assert d['liczba_formul_oslabiajacych'] >= 4


def test_formuly_oslabiajace_powoduja_naruszenie():
    """Nadmiar formuł kategorycznych = FAIL (kanon: osłabiają, nie wzmacniają)."""
    tekst = ('Oczywistym jest. Bezsprzecznie. Jednoznacznie. Kategorycznie. '
             'Nie ulega wątpliwości. Sąd musi uznać.')
    d = styl_api.diagnozuj(tekst, 'sciezka_sn')
    assert d['status'] == 'FAIL'
    assert any('OSLABIAJACE' in n for n in d['naruszenia'])


def test_introductores_fortes_realne_dalej_dzialaja():
    """Łacińskie zwroty techniczne nadal liczą się jako wzmocnienie."""
    tekst = 'Pozwany działał a contrario do art. 5 k.c. in concreto expressis verbis.'
    d = styl_api.diagnozuj(tekst, 'liberalny')
    assert d['liczba_introductores_fortes'] >= 3


# ─── W-jezyk-3: most wymaga subsumpcji ───────────────────────────────────────

def test_most_bez_subsumpcji_upada():
    """Przeskok przez subsumpcję: norma+autorytet+skutek bez aktu zastosowania -> FAIL."""
    akapit = ('Pozwany dopuścił się czynu niedozwolonego. Zgodnie z art. 415 k.c. '
              'kto wyrządza szkodę, zobowiązany jest do jej naprawienia. Wyrok SN '
              'I CSK 12/20 potwierdza tę wykładnię. Wnoszę o zasądzenie odszkodowania.')
    m = styl_api.most(akapit)
    assert m['ok'] is False
    assert 'subsumpcja' in m['brakujace_elementy']


def test_most_z_subsumpcja_domyka_sie():
    """Most z językowym aktem subsumpcji (odnosząc powyższe na grunt niniejszej) -> ok."""
    akapit = ('Pozwany wyrządził szkodę. Zgodnie z art. 415 k.c. kto z winy swej '
              'wyrządził szkodę, obowiązany jest do jej naprawienia, co potwierdza '
              'wyrok SN I CSK 12/20. Odnosząc powyższe na grunt niniejszej sprawy, '
              'zachowanie pozwanego wypełnia znamiona deliktu, wobec czego wnoszę '
              'o zasądzenie odszkodowania.')
    m = styl_api.most(akapit)
    assert 'subsumpcja' not in m['brakujace_elementy']
    assert m['ok'] is True


# ─── W-jezyk-5: matryca potoczne->prawnicze + skala poziomów ─────────────────

def test_potocyzm_wykryty_i_zmapowany():
    """'nie zapłacił' -> wykrywane z propozycją mikroredakcji jurydycznej."""
    d = styl_api.diagnozuj('Pozwany nie zapłacił należności w terminie.', 'rygor')
    assert len(d['znaleziska_potocyzmy']) >= 1
    wpis = d['znaleziska_potocyzmy'][0]
    assert wpis['potoczne'] == 'nie zapłacił'
    assert 'wymagalnego świadczenia' in wpis['zamiennik']


def test_poziom_jakosci_klasyfikowany():
    """Skala 5-poziomowa: tekst z potocyzmem nie osiąga poziomu eksperckiego."""
    d_potoczny = styl_api.diagnozuj('Pozwany nie zapłacił i kłamie.', 'rygor')
    assert d_potoczny['poziom_jakosci'] in ('niedopuszczalny', 'poprawny')

    d_zly = styl_api.diagnozuj('Oczywistym jest. Bezsprzecznie. Wydaje się, że tak.', 'rygor')
    assert d_zly['poziom_jakosci'] == 'niedopuszczalny'


# ─── W-bramki-4: status głębi jako samodzielny wynik dla Gate 6 ──────────────

def test_status_glebi_jest_w_wyniku():
    """Diagnostyka eksponuje status_glebi (most+gęstość) niezależnie od fraz zakazanych."""
    d = styl_api.diagnozuj('Krótki płaski tekst bez argumentacji.', 'sciezka_sn')
    assert 'status_glebi' in d
    assert d['status_glebi'] == 'FAIL'
    assert d['powod_glebi'], 'status głębi FAIL musi nieść powód (most/gęstość)'


def test_status_glebi_niezalezny_od_zakazanych_fraz():
    """
    Pismo bez fraz zakazanych, ale o zerowej głębi (brak mostów, niska gęstość),
    ma status_glebi=FAIL — Gate 6 może to skonsumować jako twardą przesłankę,
    nawet gdy lista hedgingu jest pusta.
    """
    tekst = ('Strona powodowa przedstawia stanowisko. Sprawa dotyczy umowy. '
             'Strona oczekuje rozstrzygnięcia.')
    d = styl_api.diagnozuj(tekst, 'rygor')
    assert d['liczba_hedging'] == 0
    assert d['liczba_formul_oslabiajacych'] == 0
    assert d['status_glebi'] == 'FAIL'


def test_kontrakt_pol_glebi_dla_gate6():
    """Stabilność interfejsu konsumowanego przez Gate 6 (CORE)."""
    d = styl_api.diagnozuj('tekst', 'rygor')
    for pole in ('status', 'status_glebi', 'powod_glebi',
                 'liczba_mostow_argumentacyjnych', 'gestosc_formul',
                 'liczba_formul_oslabiajacych', 'poziom_jakosci'):
        assert pole in d, f'Gate 6 oczekuje pola {pole}'


def test_progi_maja_limit_formul_oslabiajacych():
    """Każdy rygor deklaruje max_formuly_oslabiajace; SN = 0 (najostrzejszy)."""
    assert PROGI_PER_RYGOR[RygorPisma.SCIEZKA_SN].max_formuly_oslabiajace == 0
    assert PROGI_PER_RYGOR[RygorPisma.LIBERALNY].max_formuly_oslabiajace >= 0
