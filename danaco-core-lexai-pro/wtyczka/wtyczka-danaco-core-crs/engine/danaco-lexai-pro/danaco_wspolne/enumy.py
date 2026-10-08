"""
Normalizacja enumów — operator może pisać naturalnie, system rozpoznaje warianty.

Zasada:
  - Mapy aliasów są case-insensitive
  - Polskie znaki diakrytyczne (ąęłńóśźż) traktowane jako równe ich ascii (aelnoszsz)
  - Liczba pojedyncza/mnoga rozpoznawane (ŚREDNIE → ŚREDNI)
  - Synonimy angielskie tylko dla intuicyjnych pojęć (medium → ŚREDNI)
  - Zwracana wartość to zawsze KANONICZNA forma (z polskimi znakami, w zdefiniowanym przypadku)

Funkcja `podpowiedz_dla_enuma` generuje czytelny komunikat błędu z propozycją
najbliższego dopasowania wykorzystując algorytm difflib.
"""

from __future__ import annotations
import unicodedata as _ud


NIEDOZWOLONA_WARTOSC = object()  # sentinel — wartości nie udało się znormalizować


def _bez_diakrytykow(s: str) -> str:
    """Usuwa polskie znaki diakrytyczne dla porównania case+akcent-insensitive.
    NFKD nie rozkłada „ł”, więc transliteracja ł/Ł → l jest jawna."""
    nfkd = _ud.normalize('NFKD', s.replace('ł', 'l').replace('Ł', 'L'))
    return ''.join(c for c in nfkd if not _ud.combining(c)).lower().strip()


def _klucze_znormalizowane(aliasy: dict, zamiana_separatorow: bool = False) -> dict:
    """Aliasy z kluczami po tej samej normalizacji co wartość wejściowa (idempotencja)."""
    wynik = {}
    for klucz, wartosc in aliasy.items():
        k = _bez_diakrytykow(klucz)
        if zamiana_separatorow:
            k = k.replace(' ', '_').replace('-', '_')
        wynik.setdefault(k, wartosc)
    return wynik


# ───────────────────────────────────────────────────────────────────────────
# Reżim procesowy
# ───────────────────────────────────────────────────────────────────────────

_ALIASY_REZIMOW = {
    # cywilny
    'cywilny': 'cywilny', 'cywilne': 'cywilny', 'cywilna': 'cywilny',
    'civil': 'cywilny',
    # karny
    'karny': 'karny', 'karne': 'karny', 'karna': 'karny',
    'criminal': 'karny',
    # administracyjny
    'administracyjny': 'administracyjny', 'administracyjne': 'administracyjny',
    'administracyjna': 'administracyjny', 'administracja': 'administracyjny',
    'admin': 'administracyjny', 'administrative': 'administracyjny',
    # podatkowy
    'podatkowy': 'podatkowy', 'podatkowe': 'podatkowy', 'podatkowa': 'podatkowy',
    'podatek': 'podatkowy', 'tax': 'podatkowy',
    # pracowniczy
    'pracowniczy': 'pracowniczy', 'pracownicze': 'pracowniczy',
    'pracownicza': 'pracowniczy', 'pracy': 'pracowniczy',
    'praca': 'pracowniczy', 'labor': 'pracowniczy',
    # ubezpieczeniowy
    'ubezpieczeniowy': 'ubezpieczeniowy', 'ubezpieczeniowe': 'ubezpieczeniowy',
    'ubezpieczeniowa': 'ubezpieczeniowy', 'ubezpieczen': 'ubezpieczeniowy',
    'zus': 'ubezpieczeniowy', 'insurance': 'ubezpieczeniowy',
    # Patch hotfix 2026-06-20 #2: aliasy kodeksów polskich (typowy wpis prawnika
    # w polu reżimu: 'KPC' zamiast 'cywilny'). Bez tego Gate 0 zwraca
    # NIEDOZWOLONA_WARTOSC i blokuje audyt.
    'kpc': 'cywilny', 'kc': 'cywilny',
    'kpk': 'karny',   'kk': 'karny',
    'kpa': 'administracyjny', 'ppsa': 'administracyjny',
    'op':  'podatkowy', 'ord': 'podatkowy',
    'kp':  'pracowniczy',
    'sus': 'ubezpieczeniowy',
}


_ALIASY_REZIMOW_N = _klucze_znormalizowane(_ALIASY_REZIMOW)


def normalizuj_rezim(wartosc: str) -> str:
    """
    Zwraca kanoniczną nazwę reżimu lub NIEDOZWOLONA_WARTOSC.
    
    Akceptuje: liczbę mnogą, pojedynczą, polskie znaki, ASCII, synonimy angielskie.
    """
    if not isinstance(wartosc, str):
        return NIEDOZWOLONA_WARTOSC
    klucz = _bez_diakrytykow(wartosc)
    return _ALIASY_REZIMOW_N.get(klucz, NIEDOZWOLONA_WARTOSC)


# ───────────────────────────────────────────────────────────────────────────
# Rola strony procesowej (Brief)
# ───────────────────────────────────────────────────────────────────────────

_ALIASY_ROL_STRONY = {
    # cywilne
    'powod': 'powód', 'powódka': 'powód', 'powodka': 'powód',
    'pozwany': 'pozwany', 'pozwana': 'pozwany',
    'wnioskodawca': 'wnioskodawca', 'wnioskodawczyni': 'wnioskodawca',
    'uczestnik': 'uczestnik', 'uczestniczka': 'uczestnik',
    'interwenient': 'interwenient', 'interwenientka': 'interwenient',
    
    # karne
    'oskarzony': 'oskarżony', 'oskarzona': 'oskarżony',
    'obwiniony': 'obwiniony', 'obwiniona': 'obwiniony',
    'pokrzywdzony': 'pokrzywdzony', 'pokrzywdzona': 'pokrzywdzony',
    'oskarzyciel': 'oskarżyciel_subsydiarny',
    'oskarzyciel_subsydiarny': 'oskarżyciel_subsydiarny',
    'subsydiarny': 'oskarżyciel_subsydiarny',
    
    # administracyjne / podatkowe
    'skarzacy': 'skarżący', 'skarzaca': 'skarżący',
    'strona_postepowania': 'strona_postępowania',
    'strona': 'strona_postępowania',
    'odwolujacy_sie': 'odwołujący_się',
    'odwolujacy': 'odwołujący_się',
    
    # uniwersalne
    'wierzyciel': 'wierzyciel', 'dluznik': 'dłużnik',
    'pelnomocnik': 'pełnomocnik', 'obronca': 'obrońca',
}


_ALIASY_ROL_STRONY_N = _klucze_znormalizowane(_ALIASY_ROL_STRONY, zamiana_separatorow=True)


def normalizuj_role_strony(wartosc: str) -> str:
    if not isinstance(wartosc, str):
        return NIEDOZWOLONA_WARTOSC
    klucz = _bez_diakrytykow(wartosc).replace(' ', '_').replace('-', '_')
    return _ALIASY_ROL_STRONY_N.get(klucz, NIEDOZWOLONA_WARTOSC)


# ───────────────────────────────────────────────────────────────────────────
# Rola dokumentu (Compas)
# ───────────────────────────────────────────────────────────────────────────

_ALIASY_ROL_DOC = {
    # RDZEŃ
    'rdzen': 'RDZEŃ', 'rdzeń': 'RDZEŃ',
    'core': 'RDZEŃ', 'kluczowy': 'RDZEŃ', 'kluczowe': 'RDZEŃ',
    'glowny': 'RDZEŃ', 'główny': 'RDZEŃ',
    
    # TŁO
    'tlo': 'TŁO', 'tło': 'TŁO',
    'background': 'TŁO', 'kontekst': 'TŁO', 'kontekstowy': 'TŁO',
    'pomocniczy': 'TŁO',  # uwaga: NIE 'POMOCNICZE' bo to osobna kategoria
    
    # POMOCNICZE
    'pomocnicze': 'POMOCNICZE',
    'auxiliary': 'POMOCNICZE',
    'aux': 'POMOCNICZE',
}


_ALIASY_ROL_DOC_N = _klucze_znormalizowane(_ALIASY_ROL_DOC)


def normalizuj_role_dokumentu(wartosc: str) -> str:
    if not isinstance(wartosc, str):
        return NIEDOZWOLONA_WARTOSC
    klucz = _bez_diakrytykow(wartosc)
    return _ALIASY_ROL_DOC_N.get(klucz, NIEDOZWOLONA_WARTOSC)


# ───────────────────────────────────────────────────────────────────────────
# Potencjał procesowy dokumentu (Compas)
# ───────────────────────────────────────────────────────────────────────────

_ALIASY_POTENCJAL = {
    # wysoki
    'wysoki': 'wysoki', 'wysokie': 'wysoki', 'wysoka': 'wysoki',
    'high': 'wysoki', 'kluczowy': 'wysoki', 'krytyczny': 'wysoki',
    
    # średni
    'sredni': 'średni', 'średni': 'średni',
    'srednie': 'średni', 'średnie': 'średni',
    'srednia': 'średni', 'średnia': 'średni',
    'medium': 'średni', 'umiarkowany': 'średni',
    
    # niski
    'niski': 'niski', 'niskie': 'niski', 'niska': 'niski',
    'low': 'niski', 'marginalny': 'niski', 'pomocniczy': 'niski',
}


_ALIASY_POTENCJAL_N = _klucze_znormalizowane(_ALIASY_POTENCJAL)


def normalizuj_potencjal(wartosc: str) -> str:
    if not isinstance(wartosc, str):
        return NIEDOZWOLONA_WARTOSC
    klucz = _bez_diakrytykow(wartosc)
    return _ALIASY_POTENCJAL_N.get(klucz, NIEDOZWOLONA_WARTOSC)


# ───────────────────────────────────────────────────────────────────────────
# Tryb pracy (Brief)
# ───────────────────────────────────────────────────────────────────────────

_ALIASY_TRYBOW = {
    'bootstrap': 'BOOTSTRAP', 'init': 'BOOTSTRAP', 'start': 'BOOTSTRAP',
    'nowa': 'BOOTSTRAP', 'nowa_sprawa': 'BOOTSTRAP',
    
    'delta': 'DELTA', 'aktualizacja': 'DELTA', 'update': 'DELTA',
    'kontynuacja': 'DELTA',
    
    'analiza': 'ANALIZA', 'analysis': 'ANALIZA',
    
    'pismo': 'PISMO', 'redakcja': 'PISMO',
    
    'intake': 'INTAKE', 'wczytanie': 'INTAKE',
    
    # EMERGENCY (S9 — Danaco LexAI Pro 9.0): tryb dla terminów <48h.
    # Pomija S7 (Strategia długoterminowa) i S8 (Mowa). Compas okrojony.
    # Audit ograniczony do Gate 0-2.
    'emergency': 'EMERGENCY', 'pilne': 'EMERGENCY', 'natychmiast': 'EMERGENCY',
    'termin_pilny': 'EMERGENCY', 'awaria': 'EMERGENCY',
    
    # REGULAR — synonim BOOTSTRAP dla nowych spraw bez specjalnego trybu
    'regular': 'BOOTSTRAP', 'standardowy': 'BOOTSTRAP', 'standard': 'BOOTSTRAP',
}


_ALIASY_TRYBOW_N = _klucze_znormalizowane(_ALIASY_TRYBOW)


def normalizuj_tryb(wartosc: str) -> str:
    if not isinstance(wartosc, str):
        return NIEDOZWOLONA_WARTOSC
    klucz = _bez_diakrytykow(wartosc).upper().lower()
    return _ALIASY_TRYBOW_N.get(klucz, NIEDOZWOLONA_WARTOSC)


# ───────────────────────────────────────────────────────────────────────────
# Generator komunikatów błędu z podpowiedzią
# ───────────────────────────────────────────────────────────────────────────

def podpowiedz_dla_enuma(wartosc: str, dozwolone: set | tuple | list,
                          nazwa_pola: str = 'wartość') -> str:
    """
    Generuje czytelny komunikat błędu dla nieprawidłowego enuma.
    
    Wykorzystuje difflib do znajdowania najbliższego dopasowania.
    Komunikat zawiera:
        - co operator wpisał
        - listę dozwolonych wartości
        - sugestię najbliższej dopasowanej wartości (jeśli istnieje)
    """
    import difflib
    dozwolone_sorted = sorted(dozwolone)
    propozycje = difflib.get_close_matches(
        str(wartosc).lower(),
        [str(d).lower() for d in dozwolone_sorted],
        n=1,
        cutoff=0.6,
    )
    
    msg = (f"Wartość '{wartosc}' nie jest dozwolona dla pola '{nazwa_pola}'. "
           f"Dozwolone: {', '.join(dozwolone_sorted)}.")
    
    if propozycje:
        # Znajdź oryginalną wartość (z odpowiednim case)
        propozycja = propozycje[0]
        oryg = next((d for d in dozwolone_sorted if str(d).lower() == propozycja),
                    propozycja)
        msg += f" Czy chodziło o '{oryg}'?"
    
    return msg
