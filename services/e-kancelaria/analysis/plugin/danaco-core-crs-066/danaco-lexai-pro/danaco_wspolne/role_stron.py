# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Profile ról stron procesowych per reżim prawny.

Mapuje sześć reżimów (cywilny, karny, administracyjny, podatkowy, pracowniczy,
ubezpieczeniowy) na właściwe nagłówki strony aktywnej i pasywnej oraz listy
dozwolonych ról.

Używane przez:
- DanacoBrief — walidacja `rola_strony` per reżim
- DanacoDraft.komparycja — wybór właściwego nagłówka strony
- DanacoAudit Gate 0 — weryfikacja zgodności roli z reżimem

Przykład użycia:
    >>> from danaco_wspolne.role_stron import naglowki_dla_rezimu, czy_rola_aktywna
    >>> naglowki_dla_rezimu('karny')
    {'aktywna': 'OSKARŻYCIEL', 'pasywna': 'OSKARŻONY'}
    >>> czy_rola_aktywna('oskarżony', 'karny')
    False
    >>> czy_rola_aktywna('oskarżyciel_subsydiarny', 'karny')
    True

Uwaga o normalizacji: wszystkie wejściowe role są przepuszczane przez
`_norm()` (lower + bez diakrytyków + spacje→podkreślenia), więc operator
może pisać "Oskarżony", "OSKARŻONY" czy "oskarzony" — wszystko będzie
rozpoznane poprawnie.
"""

from __future__ import annotations
import unicodedata as _ud
from typing import Optional


def _norm(s: str) -> str:
    """Normalizuje wartość roli do postaci porównywalnej (lower, bez diakrytyków,
    spacje i myślniki → podkreślenia)."""
    if not isinstance(s, str):
        return ''
    nfkd = _ud.normalize('NFKD', s)
    bez_dia = ''.join(c for c in nfkd if not _ud.combining(c))
    return bez_dia.lower().strip().replace(' ', '_').replace('-', '_')


# ───────────────────────────────────────────────────────────────────────────
# Główna mapa — reżim → role + nagłówki
# ───────────────────────────────────────────────────────────────────────────

# Każdy reżim ma:
#   aktywna       — krotka nazw ról strony "wnoszącej" (powód, oskarżyciel, ...)
#   pasywna       — krotka nazw ról strony "biernej" (pozwany, oskarżony, ...)
#   pomocnicza    — krotka nazw ról uczestników niesamodzielnych (obrońca, kurator)
#   naglowek_aktywnej  — nagłówek dla strony aktywnej w komparycji
#   naglowek_pasywnej  — nagłówek dla strony pasywnej w komparycji

ROLE_PER_REZIM: dict[str, dict] = {
    'cywilny': {
        'aktywna': ('powód', 'powódka', 'wnioskodawca', 'wnioskodawczyni',
                    'uczestnik', 'interwenient'),
        'pasywna': ('pozwany', 'pozwana', 'uczestnik'),
        'pomocnicza': ('pełnomocnik', 'kurator', 'interwenient_uboczny'),
        'naglowek_aktywnej': 'POWÓD',
        'naglowek_pasywnej': 'POZWANY',
    },
    'karny': {
        'aktywna': ('oskarżyciel', 'oskarżyciel_publiczny',
                    'oskarżyciel_subsydiarny', 'oskarżyciel_posiłkowy',
                    'oskarżyciel_prywatny', 'pokrzywdzony', 'prokurator'),
        'pasywna': ('oskarżony', 'oskarżona', 'obwiniony', 'obwiniona',
                    'skazany', 'skazana', 'podejrzany'),
        'pomocnicza': ('obrońca', 'pełnomocnik', 'kurator',
                       'przedstawiciel_ustawowy'),
        'naglowek_aktywnej': 'OSKARŻYCIEL',
        'naglowek_pasywnej': 'OSKARŻONY',
    },
    'administracyjny': {
        'aktywna': ('skarżący', 'skarżąca', 'wnioskodawca',
                    'strona_postępowania'),
        'pasywna': ('organ', 'organ_administracji',
                    'organ_administracji_publicznej'),
        'pomocnicza': ('uczestnik', 'pełnomocnik'),
        'naglowek_aktywnej': 'SKARŻĄCY',
        'naglowek_pasywnej': 'ORGAN',
    },
    'podatkowy': {
        'aktywna': ('podatnik', 'płatnik', 'inkasent',
                    'spadkobierca_podatnika', 'osoba_trzecia'),
        'pasywna': ('organ_podatkowy', 'dyrektor_kis',
                    'naczelnik_us', 'dyrektor_is', 'naczelnik_uskarbowego'),
        'pomocnicza': ('pełnomocnik', 'doradca_podatkowy'),
        'naglowek_aktywnej': 'PODATNIK',
        'naglowek_pasywnej': 'ORGAN PODATKOWY',
    },
    'pracowniczy': {
        'aktywna': ('pracownik', 'były_pracownik', 'powód'),
        'pasywna': ('pracodawca', 'były_pracodawca', 'pozwany'),
        'pomocnicza': ('pełnomocnik', 'inspektor_pracy'),
        'naglowek_aktywnej': 'PRACOWNIK',
        'naglowek_pasywnej': 'PRACODAWCA',
    },
    'ubezpieczeniowy': {
        'aktywna': ('odwołujący', 'odwołująca', 'odwołujący_się',
                    'wnioskodawca', 'ubezpieczony', 'ubezpieczona'),
        'pasywna': ('organ_rentowy', 'zus', 'krus'),
        'pomocnicza': ('zainteresowany', 'pełnomocnik'),
        'naglowek_aktywnej': 'ODWOŁUJĄCY',
        'naglowek_pasywnej': 'ORGAN RENTOWY',
    },
}


# Dla DanacoAudit Gate 0 — szybka mapa profil → reżimy w których profil jest dozwolony.
# (Uzupełnienie istniejącej walidacji w audit.py.)
PROFIL_DOZWOLONY_W_REZIMACH: dict[str, tuple[str, ...]] = {
    'pozew': ('cywilny', 'pracowniczy'),
    'odpowiedz_na_pozew': ('cywilny', 'pracowniczy'),
    'sprzeciw': ('cywilny', 'pracowniczy'),
    'apelacja': ('cywilny', 'karny', 'administracyjny',
                 'pracowniczy', 'ubezpieczeniowy'),
    'zazalenie': ('cywilny', 'karny', 'administracyjny',
                  'pracowniczy', 'ubezpieczeniowy'),
    'skarga_kasacyjna': ('cywilny', 'karny', 'administracyjny',
                         'pracowniczy', 'ubezpieczeniowy'),
    'skarga_wsa': ('administracyjny', 'podatkowy'),
    'wniosek': ('cywilny', 'karny', 'administracyjny',
                'podatkowy', 'pracowniczy', 'ubezpieczeniowy'),
    'odwolanie': ('administracyjny', 'podatkowy', 'ubezpieczeniowy'),
    'subsydiarny_akt_oskarzenia': ('karny',),
    'oswiadczenie': ('cywilny', 'karny', 'administracyjny',
                     'podatkowy', 'pracowniczy', 'ubezpieczeniowy'),
}


# ───────────────────────────────────────────────────────────────────────────
# API publiczne
# ───────────────────────────────────────────────────────────────────────────

def naglowki_dla_rezimu(rezim: str) -> dict:
    """
    Zwraca słownik {'aktywna': str, 'pasywna': str} z nagłówkami dla
    komparycji pisma w danym reżimie.

    Dla reżimu nieznanego zwraca defaulty cywilne (POWÓD/POZWANY) — to
    bezpieczny fallback nie psujący istniejących pism cywilnych przed
    migracją.

    >>> naglowki_dla_rezimu('karny')
    {'aktywna': 'OSKARŻYCIEL', 'pasywna': 'OSKARŻONY'}
    >>> naglowki_dla_rezimu('podatkowy')
    {'aktywna': 'PODATNIK', 'pasywna': 'ORGAN PODATKOWY'}
    """
    rez = (rezim or '').lower().strip()
    info = ROLE_PER_REZIM.get(rez, ROLE_PER_REZIM['cywilny'])
    return {
        'aktywna': info['naglowek_aktywnej'],
        'pasywna': info['naglowek_pasywnej'],
    }


def dozwolone_role_aktywne(rezim: str) -> tuple[str, ...]:
    """Krotka kanonicznych nazw ról aktywnych dozwolonych w reżimie."""
    rez = (rezim or '').lower().strip()
    return ROLE_PER_REZIM.get(rez, ROLE_PER_REZIM['cywilny'])['aktywna']


def dozwolone_role_pasywne(rezim: str) -> tuple[str, ...]:
    """Krotka kanonicznych nazw ról pasywnych dozwolonych w reżimie."""
    rez = (rezim or '').lower().strip()
    return ROLE_PER_REZIM.get(rez, ROLE_PER_REZIM['cywilny'])['pasywna']


def dozwolone_role_pomocnicze(rezim: str) -> tuple[str, ...]:
    """Krotka kanonicznych nazw ról pomocniczych dozwolonych w reżimie."""
    rez = (rezim or '').lower().strip()
    info = ROLE_PER_REZIM.get(rez, ROLE_PER_REZIM['cywilny'])
    return info.get('pomocnicza', ())


def wszystkie_dozwolone_role(rezim: str) -> tuple[str, ...]:
    """Krotka wszystkich ról (aktywne + pasywne + pomocnicze) dla reżimu."""
    return (
        *dozwolone_role_aktywne(rezim),
        *dozwolone_role_pasywne(rezim),
        *dozwolone_role_pomocnicze(rezim),
    )


def czy_rola_aktywna(rola: str, rezim: str) -> bool:
    """Czy podana rola należy do listy aktywnych w reżimie."""
    rola_n = _norm(rola)
    for r in dozwolone_role_aktywne(rezim):
        if _norm(r) == rola_n:
            return True
    return False


def czy_rola_pasywna(rola: str, rezim: str) -> bool:
    """Czy podana rola należy do listy pasywnych w reżimie."""
    rola_n = _norm(rola)
    for r in dozwolone_role_pasywne(rezim):
        if _norm(r) == rola_n:
            return True
    return False


def klasyfikuj_role(rola: str, rezim: str) -> str:
    """
    Zwraca jedną z wartości: 'aktywna', 'pasywna', 'pomocnicza', 'nieznana'.
    """
    rola_n = _norm(rola)
    for kategoria, lista_metod in [
        ('aktywna', dozwolone_role_aktywne),
        ('pasywna', dozwolone_role_pasywne),
        ('pomocnicza', dozwolone_role_pomocnicze),
    ]:
        for r in lista_metod(rezim):
            if _norm(r) == rola_n:
                return kategoria
    return 'nieznana'


def waliduj_role_w_rezimie(rola: str, rezim: str) -> Optional[str]:
    """
    Sprawdza czy rola jest dozwolona w reżimie. Zwraca None jeśli OK, lub
    komunikat błędu z podpowiedzią najbliższych dopasowań.

    >>> waliduj_role_w_rezimie('powód', 'cywilny')   # OK
    >>> waliduj_role_w_rezimie('oskarżony', 'cywilny')   # nie pasuje
    "Rola 'oskarżony' nie jest dozwolona w reżimie 'cywilny'..."
    """
    if klasyfikuj_role(rola, rezim) != 'nieznana':
        return None

    import difflib
    wszystkie = wszystkie_dozwolone_role(rezim)
    propozycje = difflib.get_close_matches(
        _norm(rola),
        [_norm(r) for r in wszystkie],
        n=2,
        cutoff=0.5,
    )
    msg = (f"Rola '{rola}' nie jest dozwolona w reżimie '{rezim}'. "
           f"Aktywne: {', '.join(dozwolone_role_aktywne(rezim))}. "
           f"Pasywne: {', '.join(dozwolone_role_pasywne(rezim))}.")

    if propozycje:
        # mapuj normalizowane propozycje z powrotem na oryginalne
        odwzorowanie = {_norm(r): r for r in wszystkie}
        oryginaly = [odwzorowanie[p] for p in propozycje if p in odwzorowanie]
        if oryginaly:
            msg += f" Czy chodziło o: {', '.join(oryginaly)}?"

    return msg


def waliduj_profil_w_rezimie(profil: str, rezim: str) -> Optional[str]:
    """
    Sprawdza czy profil pisma (apelacja, pozew, ...) jest dozwolony w reżimie.

    Zwraca None jeśli OK, lub komunikat błędu wskazujący właściwe reżimy.
    """
    profil_n = (profil or '').lower().strip()
    rez = (rezim or '').lower().strip()
    if profil_n not in PROFIL_DOZWOLONY_W_REZIMACH:
        return None  # profil nieznany — walidacja gdzie indziej (DanacoDraft)

    dozwolone = PROFIL_DOZWOLONY_W_REZIMACH[profil_n]
    if rez in dozwolone:
        return None

    return (f"Profil '{profil}' jest dozwolony tylko w reżimach: "
            f"{', '.join(dozwolone)}. Reżim '{rezim}' jest nieprawidłowy "
            f"dla tego typu pisma.")


# ───────────────────────────────────────────────────────────────────────────
# Wzorce regex dla parsowania komparycji
# ───────────────────────────────────────────────────────────────────────────

def regex_strony_pasywnej_dla_rezimu(rezim: str) -> str:
    """
    Buduje wzorzec regex łapiący nazwę strony pasywnej z tekstu komparycji.

    Przykład rezultatu (dla 'karny'):
        r'(?:Oskarżony|Oskarżona|Obwiniony|...): \\s*([^,;\\n]+)'
    """
    role_p = dozwolone_role_pasywne(rezim)
    # Generuj alternatywy z wielką literą początkową ORAZ małą literą
    warianty = []
    for r in role_p:
        bez_pol = r.replace('_', ' ')
        warianty.extend([
            bez_pol.capitalize(),
            bez_pol.upper(),
            bez_pol.title(),
            bez_pol,
        ])
    # Deduplikacja zachowując kolejność
    seen = set()
    unique = []
    for w in warianty:
        if w not in seen:
            seen.add(w)
            unique.append(w)
    pattern = r'(?:' + '|'.join(unique) + r')'
    return pattern


if __name__ == '__main__':
    # Smoke test — pokazuje cały zakres działania
    import json
    print("=== Nagłówki per reżim ===")
    for rez in ROLE_PER_REZIM:
        print(f"  {rez:20s} → {naglowki_dla_rezimu(rez)}")

    print("\n=== Walidacja przykładów ===")
    przyklady = [
        ('powód', 'cywilny'),
        ('oskarżony', 'cywilny'),  # ZŁE
        ('oskarżony', 'karny'),
        ('podatnik', 'podatkowy'),
        ('powod', 'karny'),  # ZŁE (cywilna rola w karnym)
        ('Oskarżony', 'karny'),  # różnica wielkości liter
        ('Pracownik', 'pracowniczy'),
    ]
    for rola, rez in przyklady:
        wynik = waliduj_role_w_rezimie(rola, rez)
        oznak = '✓' if wynik is None else '✗'
        print(f"  {oznak} {rola:20s} w {rez:18s} → "
              f"{'OK' if wynik is None else wynik}")

    print("\n=== Profil w reżimie ===")
    pary = [
        ('skarga_wsa', 'administracyjny'),
        ('skarga_wsa', 'cywilny'),  # ZŁE
        ('apelacja', 'karny'),
        ('subsydiarny_akt_oskarzenia', 'karny'),
        ('subsydiarny_akt_oskarzenia', 'cywilny'),  # ZŁE
    ]
    for prof, rez in pary:
        wynik = waliduj_profil_w_rezimie(prof, rez)
        oznak = '✓' if wynik is None else '✗'
        print(f"  {oznak} {prof:30s} + {rez:18s} → "
              f"{'OK' if wynik is None else wynik}")
