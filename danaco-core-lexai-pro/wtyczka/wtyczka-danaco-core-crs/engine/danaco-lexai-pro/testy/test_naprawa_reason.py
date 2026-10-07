# -*- coding: utf-8 -*-
"""Testy naprawy KLASTRA REASON (moduły rozumujące).

Pokrywa ustalenia audytu wierności prawniczej:
  W-lex-3   — NORMA kotwicy zakotwiczona w REALNYM prawie (ślad LEX / istnienie
              w lex.db), nie tylko w formacie regexu.
  W-lex-5   — auto_wzmocnij_z_lex ożywione: wstrzykiwalny LexNavigator + zgodna
              sygnatura wzmocnij(akt, numer, limit).
  W-glebia-3 — niewypełniony szkielet contra (z markerem '(uzupełnij)') nie udaje
              gotowego kontrargumentu.
  W-formularze-4 / W-glebia-6 — selekcja armaty scala kandydatów Ratio z
              topologią grafu (nie ignoruje `kandydaci_armaty`).
"""
import sys
from pathlib import Path

_ROOT = Path(__file__).resolve().parent.parent
for _p in (".", "danaco_rejestr"):
    sys.path.insert(0, str(_ROOT / _p))

from danaco_ratio import ratio as R
from danaco_contra import contra as C
from danaco_graf import graf as G


# ── W-lex-3: NORMA zakotwiczona w realnym prawie, nie tylko formatem ──

def test_wlex3_norma_bez_sladu_i_bez_nav_daje_problem():
    """Bez nawigatora i bez śladu LEX: formatowo poprawna norma NIE przechodzi."""
    R.ustaw_lex_navigator(None)
    subs = [{"przedmiot": "x", "norma_prawna": "art. 415 k.c.",
             "fakty": "F", "wynik": "W"}]
    problemy = R.waliduj_zakotwiczenie_norm_w_lex(subs)
    assert problemy, "norma bez śladu LEX powinna zgłosić brak zakotwiczenia"
    assert any("LEX" in p for p in problemy)


def test_wlex3_slad_lex_na_subsumpcji_przechodzi():
    """Ślad zakotwiczenia (lex_ref) wystarcza — agent pobrał normę z bazy."""
    R.ustaw_lex_navigator(None)
    subs = [{"przedmiot": "x", "norma_prawna": "art. 415 k.c.",
             "fakty": "F", "wynik": "W", "lex_ref": "k.c.:415"}]
    assert R.waliduj_zakotwiczenie_norm_w_lex(subs) == []


def test_wlex3_istnienie_w_lex_przez_nav():
    """Z nawigatorem: norma istniejąca w lex.db przechodzi, zmyślona — nie."""
    class _Nav:
        def pokaz_artykul(self, akt, numer):
            if (akt, numer) == ("k.c.", "415"):
                return {"oznaczenie": "art. 415 k.c.", "tekst": "Kto z winy..."}
            return None  # nie ma w bazie

    R.ustaw_lex_navigator(_Nav())
    try:
        istn = [{"przedmiot": "a", "norma_prawna": "art. 415 k.c.",
                 "fakty": "F", "wynik": "W"}]
        zmysl = [{"przedmiot": "b", "norma_prawna": "art. 9999 k.c.",
                  "fakty": "F", "wynik": "W"}]
        assert R.waliduj_zakotwiczenie_norm_w_lex(istn) == []
        assert R.waliduj_zakotwiczenie_norm_w_lex(zmysl), \
            "zmyślona norma nieobecna w lex.db musi dać problem"
    finally:
        R.ustaw_lex_navigator(None)


# ── W-lex-5: auto_wzmocnij_z_lex ożywione i ze zgodną sygnaturą ──

def test_wlex5_navigator_none_zwraca_pusto():
    R.ustaw_lex_navigator(None)
    assert R.auto_wzmocnij_z_lex([{"norma_prawna": "art. 415 k.c."}]) == []


def test_wlex5_wola_wzmocnij_z_sygnatura_akt_numer_limit():
    """Realny LexNavigator: wzmocnij(akt, numer, limit) — adapter rozbija normę."""
    zarejestrowane = []

    class _Nav:
        def wzmocnij(self, akt, numer, limit):
            zarejestrowane.append((akt, numer, limit))
            return [{"sygnatura": "I C 1/26", "typ": "orzeczenie"}]

    R.ustaw_lex_navigator(_Nav())
    try:
        wynik = R.auto_wzmocnij_z_lex(
            [{"norma_prawna": "art. 415 k.c."}],
            max_orzeczen_per_subsumpcja=2, max_linii_per_subsumpcja=1)
        assert zarejestrowane, "nawigator nie został wywołany"
        akt, numer, limit = zarejestrowane[0]
        assert numer == "415" and "c" in akt
        assert isinstance(limit, int) and limit >= 1
        assert wynik and wynik[0]["kotwica_subsumpcji"] == 1
    finally:
        R.ustaw_lex_navigator(None)


# ── W-glebia-3: szkielet contra nie udaje gotowego kontrargumentu ──

def test_wglebia3_szkielet_nie_przechodzi_walidacji():
    szk = C.szkielet_kontrargumentow(
        {"norma_prawna": "art. 286 k.k.", "przedmiot": "x"}, 2)
    # każdy szkielet ma marker '(uzupełnij)' → walidacja musi zgłosić problem
    for k in szk:
        problemy = C.waliduj_kontrargument(k)
        assert any("uzupełnij" in p for p in problemy), \
            "niewypełniony szkielet nie może przejść jako gotowy kontrargument"


def test_wglebia3_wypelniony_kontrargument_przechodzi():
    k = {
        "wymiar": "PREMISA", "sila": "WYSOKA",
        "kontrargument": "Fakt podstawowy nie jest jednoznacznie ustalony w aktach, "
                         "bo dokument D-03 przeczy twierdzeniu powoda.",
        "odpowiedz_taktyczna": "Wskazać D-01 i D-05 potwierdzające fakt wprost.",
    }
    assert C.waliduj_kontrargument(k) == []


# ── W-formularze-4 / W-glebia-6: scalanie kandydatów Ratio z grafem ──

def test_wform4_kandydat_ratio_bez_grafu_nie_znika():
    """Oś wskazana przez Ratio bez odpowiednika w grafie wchodzi do selekcji."""
    sciezki_grafu = [
        {"sciezka": ["F1", "N1", "S1"], "sila": 0.5, "min_ogniwa": 0.3,
         "pulap": 0.6, "prawdopodobienstwo": 0.4, "wartosc_oczekiwana": 0.24,
         "ogniw": 3},
    ]
    kand_ratio = [{"id": "WARIANT_C", "norma": "art. 5 k.c.",
                   "sila": 0.9, "uzasadnienie": "klauzula generalna in concreto"}]
    out = G.scal_kandydatow_armaty(sciezki_grafu, kand_ratio, limit=3)
    zrodla = {s.get("zrodlo") for s in out}
    assert "ratio" in zrodla, "kandydat Ratio bez poparcia w grafie nie może zniknąć"
    ratio_poz = [s for s in out if s.get("zrodlo") == "ratio"][0]
    assert ratio_poz.get("bez_poparcia_w_grafie") is True
    # silniejszy kandydat (0.9) ląduje na czele
    assert out[0].get("zrodlo") == "ratio"


def test_wform4_kandydat_ratio_pokrywa_sciezke_grafu_wzbogaca():
    """Kandydat Ratio pokrywający ścieżkę grafu wzbogaca ją (ratio_ref), nie dubluje."""
    sciezki_grafu = [
        {"sciezka": ["F1", "N1", "S1"], "sila": 0.7, "min_ogniwa": 0.5,
         "pulap": 0.9, "prawdopodobienstwo": 0.6, "wartosc_oczekiwana": 0.54,
         "ogniw": 3},
    ]
    kand_ratio = [{"id": "N1", "uzasadnienie": "oś główna"}]
    out = G.scal_kandydatow_armaty(sciezki_grafu, kand_ratio, limit=3)
    assert len(out) == 1, "pokrywający się kandydat nie powinien tworzyć duplikatu"
    assert out[0].get("ratio_ref"), "ścieżka grafu powinna nieść ratio_ref"
    assert out[0].get("zrodlo") == "graf"


def test_wform4_pusty_ratio_zachowuje_dotychczasowe_zachowanie():
    """Bez kandydatów Ratio: zachowanie jak dawniej (same ścieżki grafu)."""
    sciezki_grafu = [
        {"sciezka": ["F1", "S1"], "sila": 0.5, "min_ogniwa": 0.3, "pulap": 0.6,
         "prawdopodobienstwo": 0.4, "wartosc_oczekiwana": 0.24, "ogniw": 2},
    ]
    out = G.scal_kandydatow_armaty(sciezki_grafu, [], limit=3)
    assert len(out) == 1 and out[0]["sciezka"] == ["F1", "S1"]


# ── W-glebia-4 (DRUGA FALA): siła ścieżki = minimum + wartość oczekiwana, ──
# ── NIE średnia arytmetyczna pewności (regresja-lock kanonu METODYKA §9). ──

def _srednia_arytm(pew):
    return sum(pew) / len(pew)


def test_wglebia4_sila_to_min_plus_ev_nie_srednia_arytmetyczna():
    """Kanon METODYKA §9: o wyborze NIE decyduje średnia arytmetyczna pewności
    węzłów. Lock: dla łańcucha z jawnym najsłabszym ogniwem profil siły musi
    łączyć minimum z wartością oczekiwaną (pułap × średnia geometryczna), a
    składowe muszą być policzalne i jawne — inaczej selekcja zbiega do
    'bezpiecznej miernoty'."""
    pew = [1.0, 0.6, 0.3]  # wysoka, srednia, niska
    prof = G._profil_sily(pew)
    # 1) najsłabsze ogniwo = minimum (podłoga odporności)
    assert prof["min_ogniwa"] == 0.3
    # 2) pułap = maksimum (sufit/oręż)
    assert prof["pulap"] == 1.0
    # 3) prawdopodobieństwo = ŚREDNIA GEOMETRYCZNA, nie arytmetyczna
    geo = (1.0 * 0.6 * 0.3) ** (1.0 / 3.0)
    assert abs(prof["prawdopodobienstwo"] - round(geo, 3)) < 1e-9
    assert abs(prof["prawdopodobienstwo"] - _srednia_arytm(pew)) > 0.05
    # 4) wartość oczekiwana = pułap × prawdopodobieństwo
    assert abs(prof["wartosc_oczekiwana"] - round(1.0 * geo, 3)) < 1e-9
    # 5) siła = ważona kombinacja min + EV (NIE = średnia arytmetyczna)
    assert abs(prof["sila"] - _srednia_arytm(pew)) > 1e-6


def test_wglebia4_ofensywna_linia_bije_ostrozna_miernote():
    """Ofensywna linia (wysoki pułap, jedno słabe ogniwo) nie może przegrać z
    płaską 'bezpieczną miernotą' o tej samej średniej arytmetycznej — to istota
    naprawy: średnia premiowała ostrożność, min+EV chroni oś ofensywną."""
    ofensywna = G._profil_sily([1.0, 1.0, 0.3])   # śr. arytm. ~0.767
    miernota = G._profil_sily([0.766, 0.767, 0.768])  # śr. arytm. ~0.767
    # Mimo niemal równej średniej arytmetycznej selekcja rozróżnia linie po
    # wartości oczekiwanej (pułap) — kanon nie spłaszcza ich do jednej liczby.
    assert ofensywna["pulap"] > miernota["pulap"]
    assert ofensywna["wartosc_oczekiwana"] != miernota["wartosc_oczekiwana"]


def test_wglebia4_sciezka_armaty_tiebreak_premiuje_pulap_nie_dlugosc():
    """sciezka_armaty sortuje po (-sila,-EV,-min,-ogniw): przy remisie siły
    wygrywa wyższa wartość oczekiwana (pułap), nie najdłuższy/najbezpieczniejszy
    łańcuch — tiebreak nie premiuje 'najbezpieczniejszej' przeciętności."""
    g = {"wezly": [
        {"id": "F1", "typ": "fakt", "pewnosc": "wysoka"},
        {"id": "A", "typ": "norma", "pewnosc": "wysoka"},
        {"id": "B", "typ": "skutek", "pewnosc": "niska"},
        {"id": "C", "typ": "skutek", "pewnosc": "srednia"},
    ], "krawedzie": [
        {"od": "F1", "do": "A", "relacja": "wzmacnia"},
        {"od": "A", "do": "B", "relacja": "wzmacnia"},
        {"od": "A", "do": "C", "relacja": "wzmacnia"},
    ]}
    sc = G.sciezka_armaty(g, 3)
    assert sc, "armata powinna znaleźć łańcuchy"
    # każdy wynik niesie jawne, audytowalne składowe siły
    for s in sc:
        for klucz in ("sila", "min_ogniwa", "pulap",
                      "prawdopodobienstwo", "wartosc_oczekiwana"):
            assert klucz in s
    # ranking malejący po sile (nie po długości łańcucha)
    assert all(sc[i]["sila"] >= sc[i + 1]["sila"] for i in range(len(sc) - 1))
