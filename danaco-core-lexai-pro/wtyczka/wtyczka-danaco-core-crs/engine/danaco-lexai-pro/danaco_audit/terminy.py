#!/usr/bin/env python3
"""
DanacoAudit — moduł kalkulacji terminów procesowych.

Realizuje obietnicę z SKILL.md o automatycznej walidacji terminów (Faza E1).
W obecnej wersji v0.4.3 — Gate 1 wykonuje **automatyczną kalkulację**
terminu zaskarżenia per profil pisma + reżim, zwraca `pozostalo_dni`,
flag `przekroczony` i konkretną podstawę prawną.

Tabela terminów (TERMINY_USTAWOWE) ujmuje 14 najczęstszych konfiguracji
profil + reżim z polskim KPC/KPK/KPA/PPSA. Operator może rozszerzać tabelę.

API:
    from danaco_audit.terminy import sprawdz_termin, oblicz_dni_do_terminu
    
    # 1. Pełna walidacja
    wynik = sprawdz_termin(
        profil='apelacja',
        rezim='karny',
        data_zdarzenia='2026-04-15',  # data ogłoszenia/doręczenia wyroku
        data_wniesienia='2026-04-25',  # planowana data wniesienia
    )
    # → {ok: True, termin_dni: 14, pozostalo_dni: 4, podstawa: 'art. 445 § 1 KPK', ...}
    
    # 2. Niskopoziomowa kalkulacja
    pozostalo = oblicz_dni_do_terminu('2026-04-15', termin_dni=14, dzis='2026-04-25')
    # → 4 (kalkulacja kalendarzowa wg KC)

Uwagi:
- KPC: termin liczony od doręczenia z uzasadnieniem (po wniosku o uzasadnienie)
- KPK: termin liczony od ogłoszenia (lub doręczenia gdy nieobecny)
- PPSA: termin od doręczenia decyzji
- Dni ustawowo wolne — zgodnie z ustawą z 18 stycznia 1951 r. o dniach wolnych
  od pracy: niedziele + 13 dni świątecznych. Sobota nie jest dniem wolnym
  ustawowo, ale jest dniem wolnym od pracy w sądach (art. 165 § 1 KPC).
"""

from datetime import date, datetime, timedelta
from typing import Optional, Union

from danaco_wspolne.progi import TERMINY_PROG_OSTRZEZENIA_DNI


class TerminError(ValueError):
    """Błąd walidacji terminów."""
    pass


# ============================================================================
# Tabela terminów ustawowych
# ============================================================================

# Format: (profil, rezim) → {dni, podstawa, od_kiedy_liczony, uwagi}
TERMINY_USTAWOWE = {
    # KARNE (KPK)
    ('apelacja', 'karny'): {
        'dni': 14,
        'podstawa': 'art. 445 § 1 KPK',
        'od_kiedy': 'doręczenie wyroku z uzasadnieniem',
        'uwagi': 'Wniosek o uzasadnienie w terminie 7 dni od ogłoszenia (art. 422 § 1 KPK)',
    },
    ('zazalenie', 'karny'): {
        'dni': 7,
        'podstawa': 'art. 460 KPK',
        'od_kiedy': 'ogłoszenie postanowienia (lub doręczenie)',
        'uwagi': '',
    },
    ('kasacja', 'karny'): {
        'dni': 30,
        'podstawa': 'art. 524 § 1 KPK',
        'od_kiedy': 'doręczenie wyroku sądu odwoławczego z uzasadnieniem',
        'uwagi': 'Tylko od orzeczeń sądu odwoławczego kończących postępowanie',
    },
    ('skarga_kasacyjna', 'karny'): {
        'dni': 30,
        'podstawa': 'art. 524 § 1 KPK',
        'od_kiedy': 'doręczenie z uzasadnieniem',
        'uwagi': '',
    },
    ('sprzeciw', 'karny'): {  # sprzeciw od wyroku nakazowego
        'dni': 7,
        'podstawa': 'art. 506 § 1 KPK',
        'od_kiedy': 'doręczenie wyroku nakazowego',
        'uwagi': '',
    },
    ('wniosek', 'karny'): {  # wniosek o uzasadnienie
        'dni': 7,
        'podstawa': 'art. 422 § 1 KPK',
        'od_kiedy': 'ogłoszenie wyroku',
        'uwagi': 'Termin na wniosek o uzasadnienie',
    },

    # CYWILNE (KPC)
    ('apelacja', 'cywilny'): {
        'dni': 14,
        'podstawa': 'art. 369 § 1 KPC',
        'od_kiedy': 'doręczenie wyroku z uzasadnieniem',
        'uwagi': 'Wniosek o uzasadnienie w terminie 7 dni od doręczenia/ogłoszenia (art. 328 § 1 KPC)',
    },
    ('zazalenie', 'cywilny'): {
        'dni': 7,
        'podstawa': 'art. 394 § 2 KPC',
        'od_kiedy': 'doręczenie postanowienia z uzasadnieniem',
        'uwagi': '',
    },
    ('skarga_kasacyjna', 'cywilny'): {
        'dni': 60,
        'podstawa': 'art. 398⁵ § 1 KPC',
        'od_kiedy': 'doręczenie wyroku sądu II instancji z uzasadnieniem',
        'uwagi': 'Dopuszczalność zależy od wartości przedmiotu zaskarżenia i rodzaju sprawy (art. 398² KPC) — zweryfikuj aktualny próg dla danej kategorii spraw.',
    },
    ('sprzeciw', 'cywilny'): {  # sprzeciw od nakazu zapłaty
        'dni': 14,
        'podstawa': 'art. 480 § 2 KPC',
        'od_kiedy': 'doręczenie nakazu zapłaty',
        'uwagi': '',
    },
    ('odpowiedz_na_pozew', 'cywilny'): {
        'dni': 14,
        'podstawa': 'art. 205¹ § 1 KPC',
        'od_kiedy': 'doręczenie pozwu wraz z zarządzeniem przewodniczącego',
        'uwagi': 'Termin wyznacza przewodniczący (nie krótszy niż dwa tygodnie); '
                 'art. 207 KPC uchylony nowelizacją z 4.07.2019. 14 dni to typowe '
                 'minimum — zweryfikuj termin z zarządzenia sądu.',
    },
    ('wniosek', 'cywilny'): {
        'dni': 7,
        'podstawa': 'art. 328 § 1 KPC',
        'od_kiedy': 'ogłoszenie wyroku (lub doręczenia)',
        'uwagi': 'Termin na wniosek o uzasadnienie',
    },

    # ADMINISTRACYJNE (PPSA + KPA)
    ('skarga_wsa', 'administracyjny'): {
        'dni': 30,
        'podstawa': 'art. 53 § 1 PPSA',
        'od_kiedy': 'doręczenie ostatecznej decyzji organu II instancji',
        'uwagi': 'W sprawach z odwołania - od doręczenia decyzji organu odwoławczego',
    },
    ('skarga_kasacyjna', 'administracyjny'): {  # skarga kasacyjna do NSA
        'dni': 30,
        'podstawa': 'art. 177 § 1 PPSA',
        'od_kiedy': 'doręczenie wyroku WSA z uzasadnieniem',
        'uwagi': 'Skarga kasacyjna do NSA',
    },
    ('zazalenie', 'administracyjny'): {
        'dni': 7,
        'podstawa': 'art. 194 § 2 PPSA',
        'od_kiedy': 'doręczenie postanowienia',
        'uwagi': '',
    },
    ('odwolanie', 'administracyjny'): {  # odwołanie od decyzji w KPA
        'dni': 14,
        'podstawa': 'art. 129 § 2 KPA',
        'od_kiedy': 'doręczenie decyzji organu I instancji',
        'uwagi': 'Postępowanie przed organem (przed sądem WSA odpowiednikiem jest skarga)',
    },

    # PODATKOWE (jak administracyjne)
    ('skarga_wsa', 'podatkowy'): {
        'dni': 30,
        'podstawa': 'art. 53 § 1 PPSA',
        'od_kiedy': 'doręczenie ostatecznej decyzji organu II instancji',
        'uwagi': 'Sprawy podatkowe — termin jak w admin',
    },
    ('odwolanie', 'podatkowy'): {
        'dni': 14,
        'podstawa': 'art. 220 OP',
        'od_kiedy': 'doręczenie decyzji organu I instancji',
        'uwagi': 'Ordynacja podatkowa',
    },

    # PRACOWNICZE
    ('apelacja', 'pracowniczy'): {
        'dni': 14,
        'podstawa': 'art. 369 § 1 KPC',
        'od_kiedy': 'doręczenie wyroku z uzasadnieniem',
        'uwagi': 'Pracownicze sprawy procesowe — KPC',
    },

    # UBEZPIECZENIOWE (KPC odpowiednio)
    ('apelacja', 'ubezpieczeniowy'): {
        'dni': 14,
        'podstawa': 'art. 369 § 1 KPC',
        'od_kiedy': 'doręczenie wyroku z uzasadnieniem',
        'uwagi': '',
    },
    ('odwolanie', 'ubezpieczeniowy'): {
        'dni': 30,
        'podstawa': 'art. 477⁹ § 1 KPC',
        'od_kiedy': 'doręczenie decyzji organu rentowego',
        'uwagi': 'Termin na odwołanie do sądu od decyzji ZUS/KRUS',
    },

    # ── R4: rozszerzenia ──

    # CYWILNE — dodatkowe konfiguracje
    ('apelacja_zaoczna', 'cywilny'): {
        'dni': 14,
        'podstawa': 'art. 367 § 2 KPC',
        'od_kiedy': 'doręczenie wyroku zaocznego z uzasadnieniem',
        'uwagi': 'Apelacja od wyroku zaocznego — strona pozwana ma najpierw sprzeciw',
    },
    ('sprzeciw_zaoczny', 'cywilny'): {
        'dni': 14,
        'podstawa': 'art. 344 § 2 KPC',
        'od_kiedy': 'doręczenie wyroku zaocznego',
        'uwagi': 'Sprzeciw od wyroku zaocznego — pozwany może wnieść zamiast apelacji',
    },
    ('skarga_o_wznowienie', 'cywilny'): {
        'dni': None,
        'miesiace': 3,  # 3 miesiące — liczone kalendarzowo (art. 407 § 1 KPC)
        'podstawa': 'art. 407 § 1 KPC',
        'od_kiedy': 'dzień, w którym strona dowiedziała się o podstawie wznowienia',
        'uwagi': '3 miesiące od dnia, w którym strona dowiedziała się o podstawie '
                 'wznowienia. Maksymalnie 5 lat od uprawomocnienia wyroku '
                 '(art. 408 KPC).',
    },
    ('zazalenie_koszty', 'cywilny'): {
        'dni': 7,
        'podstawa': 'art. 394 § 2 KPC',
        'od_kiedy': 'doręczenie postanowienia o kosztach z uzasadnieniem',
        'uwagi': 'Zażalenie na postanowienie o kosztach (art. 394 § 1 pkt 9 KPC)',
    },
    ('przywrocenie_terminu', 'cywilny'): {
        'dni': 7,
        'podstawa': 'art. 168 § 1 KPC',
        'od_kiedy': 'ustanie przyczyny uchybienia terminu',
        'uwagi': '7 dni od ustania przyczyny. Maksymalnie 1 rok od uchybienia '
                 'terminu (art. 169 § 4 KPC) — po roku tylko przy nadzwyczajnych '
                 'okolicznościach.',
    },
    ('zarzuty_egzekucyjne', 'cywilny'): {
        'dni': 14,
        'podstawa': 'art. 840 KPC',
        'od_kiedy': 'doręczenie tytułu wykonawczego',
        'uwagi': 'Powództwo o pozbawienie wykonalności tytułu wykonawczego',
    },
    ('zarzuty_nakaz', 'cywilny'): {
        'dni': 14,
        'podstawa': 'art. 491 § 1 KPC',
        'od_kiedy': 'doręczenie nakazu zapłaty w postępowaniu nakazowym',
        'uwagi': 'Zarzuty od nakazu zapłaty w postępowaniu nakazowym',
    },
    ('odpowiedz_apelacja', 'cywilny'): {
        'dni': 14,
        'podstawa': 'art. 372 KPC',
        'od_kiedy': 'doręczenie odpisu apelacji strony przeciwnej',
        'uwagi': '',
    },

    # KARNE — dodatkowe konfiguracje
    ('przywrocenie_terminu', 'karny'): {
        'dni': 7,
        'podstawa': 'art. 126 § 1 KPK',
        'od_kiedy': 'ustanie przeszkody do dotrzymania terminu',
        'uwagi': '',
    },
    ('subsydiarny_akt_oskarzenia', 'karny'): {
        'dni': 30,
        'podstawa': 'art. 55 § 1 KPK',
        'od_kiedy': 'doręczenie zawiadomienia o powtórnym umorzeniu '
                    'lub odmowie wszczęcia postępowania',
        'uwagi': 'Subsydiarny akt oskarżenia po ponownym umorzeniu',
    },
    ('skarga_kasacyjna_karny', 'karny'): {
        'dni': 30,
        'podstawa': 'art. 524 § 1 KPK',
        'od_kiedy': 'doręczenie wyroku sądu odwoławczego z uzasadnieniem',
        'uwagi': 'Tylko od orzeczeń sądu odwoławczego kończących postępowanie',
    },
    ('zazalenie_areszt', 'karny'): {
        'dni': 7,
        'podstawa': 'art. 252 § 1 KPK',
        'od_kiedy': 'ogłoszenie postanowienia o tymczasowym aresztowaniu',
        'uwagi': 'Zażalenie na postanowienie o tymczasowym aresztowaniu',
    },
    ('skarga_o_wznowienie', 'karny'): {
        'dni': None,  # bezterminowa
        'podstawa': 'art. 540 KPK',
        'od_kiedy': '—',
        'uwagi': 'Wznowienie postępowania karnego — bezterminowa, ale wymaga '
                 'spełnienia przesłanek z art. 540 KPK (np. nowe fakty/dowody)',
    },

    # ADMINISTRACYJNE — dodatkowe konfiguracje
    ('skarga_bezczynnosc', 'administracyjny'): {
        'dni': None,  # po wezwaniu — termin nie biegnie ustawowo
        'podstawa': 'art. 53 § 2 PPSA',
        'od_kiedy': 'po wniesieniu ponaglenia (art. 37 KPA)',
        'uwagi': 'Skarga na bezczynność — wymaga wcześniejszego ponaglenia. '
                 'Brak terminu ustawowego dla samej skargi po ponagleniu.',
    },
    ('skarga_konstytucyjna', 'administracyjny'): {
        'dni': None,
        'miesiace': 3,  # 3 miesiące — liczone kalendarzowo
        'podstawa': 'art. 46 ust. 1 ustawy o TK',
        'od_kiedy': 'doręczenie ostatecznego orzeczenia',
        'uwagi': 'Skarga konstytucyjna — 3 miesiące od ostatecznego orzeczenia. '
                 'Wymagana wcześniejsza próba zaskarżenia.',
    },
    ('skarga_etpcz', 'administracyjny'): {
        'dni': None,
        'miesiace': 4,  # 4 miesiące (Protokół 15) — liczone kalendarzowo, nie 120 dni
        'podstawa': 'art. 35 ust. 1 EKPC (po Protokole 15)',
        'od_kiedy': 'doręczenie ostatecznego orzeczenia krajowego',
        'uwagi': 'Skarga do ETPCz — 4 miesiące od ostatecznego orzeczenia '
                 'krajowego. Wymaga wyczerpania środków krajowych.',
    },
    ('odpowiedz_skarga_wsa', 'administracyjny'): {
        'dni': 30,
        'podstawa': 'art. 54 § 2 PPSA',
        'od_kiedy': 'doręczenie skargi przez sąd',
        'uwagi': 'Odpowiedź organu na skargę WSA',
    },
    ('zazalenie_areszt_admin', 'administracyjny'): {
        'dni': 7,
        'podstawa': 'art. 194 § 2 PPSA',
        'od_kiedy': 'doręczenie postanowienia',
        'uwagi': '',
    },
    ('wniosek_uzasadnienie', 'administracyjny'): {
        'dni': 7,
        'podstawa': 'art. 141 § 1 PPSA',
        'od_kiedy': 'ogłoszenie wyroku',
        'uwagi': 'Wniosek o uzasadnienie wyroku WSA — warunek wniesienia kasacji',
    },

    # PODATKOWE — dodatkowe
    ('skarga_kasacyjna', 'podatkowy'): {
        'dni': 30,
        'podstawa': 'art. 177 § 1 PPSA',
        'od_kiedy': 'doręczenie wyroku WSA z uzasadnieniem',
        'uwagi': 'Skarga kasacyjna do NSA w sprawach podatkowych',
    },
    ('zazalenie', 'podatkowy'): {
        'dni': 7,
        'podstawa': 'art. 236 § 2 OP',
        'od_kiedy': 'doręczenie postanowienia',
        'uwagi': 'Zażalenie w postępowaniu podatkowym',
    },
    ('wniosek_interpretacja', 'podatkowy'): {
        'dni': None,
        'podstawa': 'art. 14b OP',
        'od_kiedy': 'brak (wniosek o indywidualną interpretację — bezterminowy)',
        'uwagi': 'Wniosek o wydanie indywidualnej interpretacji podatkowej',
    },
    ('skarga_uo_interpretacja', 'podatkowy'): {
        'dni': 30,
        'podstawa': 'art. 53 § 2a PPSA',
        'od_kiedy': 'doręczenie indywidualnej interpretacji',
        'uwagi': 'Skarga na indywidualną interpretację podatkową — bez '
                 'konieczności wezwania do usunięcia naruszenia prawa',
    },

    # PRACOWNICZE — dodatkowe
    ('zazalenie', 'pracowniczy'): {
        'dni': 7,
        'podstawa': 'art. 394 § 2 KPC',
        'od_kiedy': 'doręczenie postanowienia z uzasadnieniem',
        'uwagi': '',
    },
    ('odpowiedz_na_pozew', 'pracowniczy'): {
        'dni': 14,
        'podstawa': 'art. 205¹ § 1 KPC',
        'od_kiedy': 'doręczenie pozwu wraz z zarządzeniem przewodniczącego',
        'uwagi': 'Termin wyznacza przewodniczący (nie krótszy niż dwa tygodnie); '
                 'art. 207 KPC uchylony nowelizacją z 4.07.2019.',
    },
    ('odwolanie_dyscyplinarne', 'pracowniczy'): {
        'dni': 14,
        'podstawa': 'art. 264 § 1 KP',
        'od_kiedy': 'doręczenie zawiadomienia o ukaraniu',
        'uwagi': 'Odwołanie od kary porządkowej do sądu pracy',
    },
    ('pozew_przywrocenie', 'pracowniczy'): {
        'dni': 21,
        'podstawa': 'art. 264 § 2 KP',
        'od_kiedy': 'doręczenie pisma rozwiązującego stosunek pracy',
        'uwagi': 'Pozew o przywrócenie do pracy — 21 dni od doręczenia '
                 'wypowiedzenia/rozwiązania (zwiększony termin od 2017 r.)',
    },
    ('pozew_odszkodowanie', 'pracowniczy'): {
        'dni': 21,
        'podstawa': 'art. 264 § 1 KP',
        'od_kiedy': 'doręczenie pisma rozwiązującego stosunek pracy',
        'uwagi': 'Pozew o odszkodowanie z tytułu wypowiedzenia',
    },

    # UBEZPIECZENIOWE — dodatkowe
    ('zazalenie', 'ubezpieczeniowy'): {
        'dni': 7,
        'podstawa': 'art. 394 § 2 KPC',
        'od_kiedy': 'doręczenie postanowienia',
        'uwagi': '',
    },
    ('skarga_kasacyjna', 'ubezpieczeniowy'): {
        'dni': 60,
        'podstawa': 'art. 398⁵ § 1 KPC',
        'od_kiedy': 'doręczenie wyroku sądu II instancji z uzasadnieniem',
        'uwagi': 'Skarga kasacyjna w sprawach ubezpieczeniowych — KPC',
    },
    ('odwolanie_lekarz_zus', 'ubezpieczeniowy'): {
        'dni': 14,
        'podstawa': 'art. 14 ust. 2 ustawy o emeryturach i rentach',
        'od_kiedy': 'doręczenie orzeczenia lekarza orzecznika ZUS',
        'uwagi': 'Sprzeciw od orzeczenia lekarza orzecznika do komisji '
                 'lekarskiej ZUS',
    },
    ('skarga_konstytucyjna', 'cywilny'): {
        'dni': None,
        'miesiace': 3,  # 3 miesiące — liczone kalendarzowo
        'podstawa': 'art. 46 ust. 1 ustawy o TK',
        'od_kiedy': 'doręczenie ostatecznego orzeczenia',
        'uwagi': '',
    },
    ('skarga_etpcz', 'cywilny'): {
        'dni': None,
        'miesiace': 4,  # 4 miesiące (Protokół 15) — liczone kalendarzowo, nie 120 dni
        'podstawa': 'art. 35 ust. 1 EKPC',
        'od_kiedy': 'doręczenie ostatecznego orzeczenia krajowego',
        'uwagi': '',
    },
    ('skarga_etpcz', 'karny'): {
        'dni': None,
        'miesiace': 4,  # 4 miesiące (Protokół 15) — liczone kalendarzowo, nie 120 dni
        'podstawa': 'art. 35 ust. 1 EKPC',
        'od_kiedy': 'doręczenie ostatecznego orzeczenia krajowego',
        'uwagi': '',
    },
}


# ============================================================================
# Funkcje pomocnicze — kalkulacja dat
# ============================================================================

def _parsuj_date(d: Union[str, date, datetime]) -> date:
    """Akceptuje str (ISO 8601), date, datetime → zwraca date."""
    if isinstance(d, datetime):
        return d.date()
    if isinstance(d, date):
        return d
    if isinstance(d, str):
        # Akceptuj format z dniem i miesiącem typu "15.04.2026" lub ISO "2026-04-15"
        d = d.strip()
        for fmt in ('%Y-%m-%d', '%d.%m.%Y', '%d-%m-%Y', '%d/%m/%Y'):
            try:
                return datetime.strptime(d, fmt).date()
            except ValueError:
                continue
        raise TerminError(f"Nieznany format daty: '{d}'. Oczekiwane: YYYY-MM-DD lub DD.MM.YYYY")
    raise TerminError(f"Nieprawidłowy typ daty: {type(d)}")


def oblicz_dni_do_terminu(
    data_zdarzenia: Union[str, date],
    termin_dni: int,
    dzis: Optional[Union[str, date]] = None,
    dzien_roboczy: bool = False,
) -> int:
    """
    Oblicza ile dni pozostało do terminu liczonego od `data_zdarzenia`.

    Zgodnie z art. 165 § 1 KPC i art. 124 KPK:
    - termin biegnie od dnia następującego po zdarzeniu
    - domyślnie zwraca **dni kalendarzowe** (nie robocze) - operator sam ocenia
      czy ostatni dzień nie wypada w sobotę/niedzielę/święto

    Args:
        dzien_roboczy: gdy True, data upływu jest przesuwana na najbliższy dzień
            roboczy (art. 115 KC, art. 165 § 1 KPC) przed policzeniem dni. Domyślnie
            False — zachowanie zgodne wstecznie (surowe dni kalendarzowe).

    Returns:
        Liczba dni POZOSTAŁYCH do upływu terminu (dodatnia gdy w terminie,
        zerowa lub ujemna gdy termin minął).
    """
    if termin_dni <= 0:
        raise TerminError(f"Termin musi być dodatni, otrzymano {termin_dni}")

    d_zdarzenia = _parsuj_date(data_zdarzenia)
    d_dzis = _parsuj_date(dzis) if dzis else date.today()

    # Termin upływa N dni po zdarzeniu (nie wliczając dnia zdarzenia - art. 165 § 1 KPC)
    data_uplywu = d_zdarzenia + timedelta(days=termin_dni)
    if dzien_roboczy:
        data_uplywu, _ = upewnij_dzien_roboczy(data_uplywu)
    pozostalo = (data_uplywu - d_dzis).days
    return pozostalo


def upewnij_dzien_roboczy(d: date) -> tuple[date, bool]:
    """
    Jeśli `d` wypada w sobotę/niedzielę lub święto państwowe,
    przesuwa na następny dzień roboczy (art. 165 § 1 KPC).
    
    Returns:
        (data po przesunięciu, czy_byla_przesunieta)
    """
    # Unia świąt bieżącego i następnego roku — przesunięcie z końca grudnia
    # może wpaść na święta styczniowe następnego roku (1 i 6 stycznia).
    swieta = _swieta_polska(d.year) | _swieta_polska(d.year + 1)
    przesunieta = False
    while d.weekday() in (5, 6) or d in swieta:
        d += timedelta(days=1)
        przesunieta = True
    return d, przesunieta


def _swieta_polska(rok: int) -> set[date]:
    """
    Polskie dni wolne ustawowo (ustawa z 18 stycznia 1951 r.).
    Wielkanoc i święta ruchome obliczone algorytmem Meeusa/Jonesa/Butchera
    (anonimowy gregoriański) — poprawnym dla wszystkich lat kalendarza
    gregoriańskiego, bez ograniczenia horyzontu.
    """
    swieta = {
        date(rok, 1, 1),    # Nowy Rok
        date(rok, 1, 6),    # Trzech Króli
        date(rok, 5, 1),    # Święto Pracy
        date(rok, 5, 3),    # Konstytucja 3 Maja
        date(rok, 8, 15),   # Wniebowzięcie NMP
        date(rok, 11, 1),   # Wszystkich Świętych
        date(rok, 11, 11),  # Niepodległość
        date(rok, 12, 25),  # Boże Narodzenie
        date(rok, 12, 26),  # Drugi dzień
    }
    # Wielkanoc — algorytm Meeusa/Jonesa/Butchera (gregoriański, bez ograniczeń lat)
    a = rok % 19
    b = rok // 100
    c = rok % 100
    d = b // 4
    e = b % 4
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i = c // 4
    k = c % 4
    L = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * L) // 451
    miesiac = (h + L - 7 * m + 114) // 31
    dzien = ((h + L - 7 * m + 114) % 31) + 1
    wielkanoc = date(rok, miesiac, dzien)
    swieta.add(wielkanoc)
    swieta.add(wielkanoc + timedelta(days=1))  # Poniedziałek wielkanocny
    swieta.add(wielkanoc + timedelta(days=49))  # Zielone Świątki
    swieta.add(wielkanoc + timedelta(days=60))  # Boże Ciało
    return swieta


# ============================================================================
# Główne API: walidacja terminów
# ============================================================================

def termin_dla_profilu(profil: str, rezim: str) -> Optional[dict]:
    """
    Zwraca specyfikację terminu dla profilu+reżimu lub None gdy nieznany.
    """
    profil = profil.lower().strip()
    rezim = rezim.lower().strip()
    return TERMINY_USTAWOWE.get((profil, rezim))


def _dodaj_okres(d: date, lata: int = 0, miesiace: int = 0) -> date:
    """Dodaje lata/miesiące do daty z poprawną obsługą końca miesiąca."""
    import calendar
    total = (d.year * 12 + (d.month - 1)) + lata * 12 + miesiace
    y, m = divmod(total, 12)
    m += 1
    day = min(d.day, calendar.monthrange(y, m)[1])
    return date(y, m, day)


def oblicz_przedawnienie(
    data_poczatku: Union[str, date, datetime],
    lata: int = 0,
    miesiace: int = 0,
    dzis: Optional[Union[str, date]] = None,
    opis: str = '',
    koniec_roku: Optional[bool] = None,
) -> dict:
    """Oblicza AUTONOMICZNIE, czy przedawnienie nastąpiło na dzień bieżący.

    Zasada (obs 1): silnik ma rozstrzygać sam, nie pisać „należy zweryfikować".
    Zarzut przedawnienia stawia się WYŁĄCZNIE, gdy `przedawnione` jest True.

    Args:
        data_poczatku: początek biegu terminu (wymagalność roszczenia / czyn) — ISO/date.
        lata, miesiace: długość ustawowego terminu przedawnienia.
        dzis: data odniesienia (domyślnie dzisiejsza — bieżąca data systemowa).
        opis: opcjonalny opis roszczenia/podstawy do werdyktu.
        koniec_roku: czy stosować art. 118 zd. 2 KC (koniec terminu na ostatni
            dzień roku kalendarzowego). None = automatycznie, gdy termin ≥ 2 lata.
            Ustaw False dla terminów szczególnych liczonych do dnia-rocznicy.

    Returns:
        dict: {przedawnione, data_poczatku, data_uplywu, data_uplywu_rocznica,
        koniec_roku_118kc, dni (±), werdykt}. `werdykt` to stanowcze zdanie
        gotowe do analizy — nigdy „zweryfikuj".
    """
    d0 = _parsuj_date(data_poczatku)
    d_uplyw_rocznica = _dodaj_okres(d0, lata, miesiace)
    # art. 118 zd. 2 KC (od 9.07.2018): jeżeli termin przedawnienia wynosi co
    # najmniej 2 lata, jego koniec przypada na ostatni dzień roku kalendarzowego.
    # Terminy krótsze niż 2 lata liczone są do dnia-rocznicy.
    laczne_miesiace = lata * 12 + miesiace
    if koniec_roku is None:
        koniec_roku = laczne_miesiace >= 24
    if koniec_roku:
        d_uplyw = date(d_uplyw_rocznica.year, 12, 31)
    else:
        d_uplyw = d_uplyw_rocznica
    d_dzis = _parsuj_date(dzis) if dzis else date.today()
    dni = (d_uplyw - d_dzis).days
    przedawnione = d_dzis > d_uplyw
    etykieta = f" ({opis})" if opis else ""
    nota_118 = ""
    if koniec_roku:
        nota_118 = (f" Koniec terminu przesunięty na ostatni dzień roku "
                    f"kalendarzowego (art. 118 zd. 2 KC; rocznica: "
                    f"{d_uplyw_rocznica.isoformat()}).")
    if przedawnione:
        werdykt = (f"Przedawnienie NASTĄPIŁO{etykieta}: bieg od {d0.isoformat()}, "
                   f"upływ {d_uplyw.isoformat()}, przekroczono o {abs(dni)} dni "
                   f"(stan na {d_dzis.isoformat()}).{nota_118} Zarzut przedawnienia zasadny.")
    else:
        werdykt = (f"Przedawnienie NIE nastąpiło{etykieta}: bieg od {d0.isoformat()}, "
                   f"upływ {d_uplyw.isoformat()}, pozostało {dni} dni "
                   f"(stan na {d_dzis.isoformat()}).{nota_118} Zarzut przedawnienia BEZZASADNY — nie podnosić.")
    return {
        'przedawnione': przedawnione,
        'data_poczatku': d0.isoformat(),
        'data_uplywu': d_uplyw.isoformat(),
        'data_uplywu_rocznica': d_uplyw_rocznica.isoformat(),
        'koniec_roku_118kc': koniec_roku,
        'dni': dni,
        'data_obliczenia': d_dzis.isoformat(),
        'werdykt': werdykt,
    }


def sprawdz_termin(
    profil: str,
    rezim: str,
    data_zdarzenia: Optional[Union[str, date]] = None,
    data_wniesienia: Optional[Union[str, date]] = None,
    dzis: Optional[Union[str, date]] = None,
) -> dict:
    """
    Główna funkcja walidacji terminu zaskarżenia.
    
    Args:
        profil: 'apelacja', 'zazalenie', 'kasacja', 'skarga_wsa', 'sprzeciw', ...
        rezim: 'karny', 'cywilny', 'administracyjny', 'podatkowy', ...
        data_zdarzenia: Data zdarzenia od którego liczy się termin
                        (ogłoszenie/doręczenie wyroku/decyzji)
        data_wniesienia: Planowana lub faktyczna data wniesienia pisma
        dzis: Override "dzisiejszej" daty (do testów)
    
    Returns:
        dict z polami:
        - ok: bool — czy termin nie został przekroczony
        - znany: bool — czy termin dla profilu+reżimu jest w tabeli
        - termin_dni: int — ustawowy termin
        - pozostalo_dni: int — ile dni jeszcze do upływu (gdy data_zdarzenia)
        - przekroczony: bool — gdy data_wniesienia po terminie
        - upływa_dnia: str — data upływu terminu (ISO)
        - upływa_dnia_roboczego: str — po przesunięciu z weekendu/święta
        - podstawa: str — podstawa prawna
        - od_kiedy: str — co rozpoczyna bieg terminu
        - uwagi: str
    """
    spec = termin_dla_profilu(profil, rezim)
    if spec is None:
        return {
            'ok': True,  # nie blokujemy gdy nie znamy
            'znany': False,
            'profil': profil,
            'rezim': rezim,
            'uwaga': (
                f"Termin nieustalony dla profilu '{profil}' w reżimie '{rezim}'. "
                f"Operator zobowiązany do samodzielnej weryfikacji terminu zaskarżenia."
            ),
        }
    
    wynik = {
        'znany': True,
        'profil': profil,
        'rezim': rezim,
        'termin_dni': spec['dni'],
        'termin_miesiace': spec.get('miesiace'),
        'podstawa': spec['podstawa'],
        'od_kiedy': spec['od_kiedy'],
        'uwagi': spec['uwagi'],
    }
    
    if data_zdarzenia is None:
        wynik['ok'] = True
        wynik['uwaga'] = (
            f"Termin {spec['dni']} dni od: {spec['od_kiedy']}. "
            f"Brak daty zdarzenia — kalkulacja niemożliwa."
        )
        return wynik
    
    d_zdarz = _parsuj_date(data_zdarzenia)
    wynik['data_zdarzenia'] = d_zdarz.isoformat()

    # Termin miesięczny (np. ETPCz 4 mies., skarga konstytucyjna/wznowienie 3 mies.)
    # liczony KALENDARZOWO przez _dodaj_okres — nie przybliżany dniami.
    miesiace = spec.get('miesiace')

    # Termin nietypowy (dni=None i brak miesiace) — bieg zależny od okoliczności
    if spec.get('dni') is None and not miesiace:
        wynik['ok'] = True
        wynik['pozostalo_dni'] = None
        wynik['uwaga'] = (f"Termin nietypowy ({spec['od_kiedy']}) — bez stałej liczby dni; "
                          f"weryfikacja operatora. Podstawa: {spec.get('podstawa')}.")
        return wynik

    # Data upływu (kalendarzowa)
    if miesiace:
        data_uplywu = _dodaj_okres(d_zdarz, miesiace=miesiace)
    else:
        data_uplywu = d_zdarz + timedelta(days=spec['dni'])
    wynik['uplywa_dnia'] = data_uplywu.isoformat()
    
    # Data upływu po przesunięciu na następny dzień roboczy
    data_uplywu_rob, przesunieta = upewnij_dzien_roboczy(data_uplywu)
    wynik['uplywa_dnia_roboczego'] = data_uplywu_rob.isoformat()
    if przesunieta:
        wynik['przesuniecie_dni'] = (data_uplywu_rob - data_uplywu).days
        wynik['uwagi_przesuniecie'] = (
            f"Termin formalny upływa {data_uplywu.isoformat()}, "
            f"ale ze względu na weekend/święto efektywnie wydłuża się "
            f"do {data_uplywu_rob.isoformat()} (art. 165 § 1 KPC)."
        )
    
    # Ile pozostało
    if data_wniesienia is not None:
        d_wnies = _parsuj_date(data_wniesienia)
        wynik['data_wniesienia'] = d_wnies.isoformat()
        # Termin zachowany gdy wniesione nie później niż w dniu upływu (lub roboczego)
        wynik['przekroczony'] = d_wnies > data_uplywu_rob
        wynik['ok'] = not wynik['przekroczony']
        if wynik['przekroczony']:
            spoznienie_dni = (d_wnies - data_uplywu_rob).days
            wynik['spoznienie_dni'] = spoznienie_dni
            wynik['blokada'] = (
                f"KRYTYCZNA: termin przekroczony o {spoznienie_dni} dni. "
                f"Termin upływał {data_uplywu_rob.isoformat()}, "
                f"pismo wnoszone {d_wnies.isoformat()}. "
                f"Rozważ wniosek o przywrócenie terminu (art. 168 KPC / art. 126 KPK)."
            )
    else:
        # Tylko dzisiaj
        d_dzis = _parsuj_date(dzis) if dzis else date.today()
        wynik['data_obliczenia'] = d_dzis.isoformat()
        pozostalo = (data_uplywu_rob - d_dzis).days
        wynik['pozostalo_dni'] = pozostalo
        wynik['ok'] = pozostalo >= 0
        if pozostalo < 0:
            wynik['przekroczony'] = True
            wynik['spoznienie_dni'] = abs(pozostalo)
            wynik['blokada'] = (
                f"Termin upłynął {abs(pozostalo)} dni temu "
                f"(upłynął {data_uplywu_rob.isoformat()})."
            )
        elif pozostalo <= TERMINY_PROG_OSTRZEZENIA_DNI:
            wynik['ostrzezenie'] = f"Pozostało tylko {pozostalo} dni do upływu terminu!"
    
    return wynik


# ============================================================================
# R4: sprawdz_termin_pro — rozszerzone API z analizą sposobu doręczenia
# ============================================================================

# Sposoby doręczenia → wpływ na pewność daty zdarzenia.
# `pewnosc_dni` to oszacowanie wartości jaką operator powinien przyjąć jako
# margines bezpieczeństwa w obliczeniach (więcej dni = mniej pewne).
SPOSOBY_DORECZENIA = {
    'ZPO_OSOBISCIE': {
        'pewnosc_pct': 100,
        'opis': 'Doręczenie osobiste z potwierdzeniem (ZPO)',
        'pewnosc_dni': 0,
    },
    'ZPO_AWIZO': {
        'pewnosc_pct': 90,
        'opis': 'Doręczenie poprzez awizo (fikcja doręczenia po 14 dniach)',
        'pewnosc_dni': 1,
    },
    'PROFIL_ZAUFANY': {
        'pewnosc_pct': 100,
        'opis': 'Doręczenie elektroniczne przez profil zaufany / e-PUAP',
        'pewnosc_dni': 0,
    },
    'PORTAL_INFORMACYJNY_SADU': {
        'pewnosc_pct': 100,
        'opis': 'Doręczenie przez Portal Informacyjny Sądu',
        'pewnosc_dni': 0,
    },
    'OGLOSZENIE': {
        'pewnosc_pct': 95,
        'opis': 'Ogłoszenie wyroku (data wpisu w protokole)',
        'pewnosc_dni': 0,
    },
    'EPUAP': {
        'pewnosc_pct': 100,
        'opis': 'e-PUAP — moment odebrania w skrzynce odbiorczej',
        'pewnosc_dni': 0,
    },
    'NIEZNANY': {
        'pewnosc_pct': 60,
        'opis': 'Sposób doręczenia nieustalony',
        'pewnosc_dni': 3,
    },
}


def sprawdz_termin_pro(
    profil: str,
    rezim: str,
    data_zdarzenia: Optional[Union[str, date]] = None,
    data_wniesienia: Optional[Union[str, date]] = None,
    sposob_doreczenia: str = 'NIEZNANY',
    dzis: Optional[Union[str, date]] = None,
    margines_dni: int = 2,
) -> dict:
    """
    Rozszerzone API walidacji terminu.

    Dodaje względem `sprawdz_termin`:
    - status: 'pewny' | 'wymaga_weryfikacji' | 'ryzykowny' | 'krytyczny'
    - pewnosc_pct: 0–100 oszacowanie pewności obliczeń
    - dies_a_quo / dies_ad_quem: precyzyjne pierwsze i ostatnie dni terminu
    - alerty: lista alertów (np. termin upływa za 2 dni, weekend, święto)
    - zalecenia_operatora: konkretne rekomendacje (np. "wnieś w piątek")
    - sposob_doreczenia: zachowuje informację jak wpłynął na pewność

    Args:
        profil, rezim, data_zdarzenia, data_wniesienia, dzis: jak w sprawdz_termin
        sposob_doreczenia: jeden z SPOSOBY_DORECZENIA keys
        margines_dni: ile dni przed upływem terminu = "ryzykowny"

    Returns:
        dict z polami jak sprawdz_termin + dodatkowo:
        - status, pewnosc_pct, dies_a_quo, dies_ad_quem,
          alerty, zalecenia_operatora, sposob_doreczenia
    """
    # Wykorzystaj sprawdz_termin jako podstawę
    podstawa = sprawdz_termin(profil, rezim, data_zdarzenia,
                                data_wniesienia, dzis)

    # Stosujemy do podstawy dodatkowe pola Pro
    sposob_info = SPOSOBY_DORECZENIA.get(sposob_doreczenia.upper(),
                                          SPOSOBY_DORECZENIA['NIEZNANY'])

    pewnosc_pct = sposob_info['pewnosc_pct']
    margines_pewnosci = sposob_info['pewnosc_dni']

    alerty = []
    zalecenia = []

    # Status na podstawie wyniku
    if not podstawa.get('znany'):
        status = 'wymaga_weryfikacji'
        pewnosc_pct = 0
        alerty.append('Termin nieustalony w bazie — wymaga weryfikacji ręcznej.')
        zalecenia.append('Sprawdź podstawę prawną w aktualnym KPC/KPK/KPA/PPSA.')
    elif podstawa.get('przekroczony'):
        status = 'krytyczny'
        pewnosc_pct = 95
        alerty.append(f"⛔ Termin PRZEKROCZONY o "
                       f"{podstawa.get('spoznienie_dni', '?')} dni.")
        zalecenia.append(
            'Rozważ wniosek o przywrócenie terminu (art. 168 § 1 KPC / '
            'art. 126 § 1 KPK) — 7 dni od ustania przeszkody. '
            'Wymagane uprawdopodobnienie przyczyny.'
        )
    elif data_zdarzenia is None:
        status = 'wymaga_weryfikacji'
        pewnosc_pct = 50
        alerty.append('Brak daty zdarzenia — kalkulacja niemożliwa.')
        zalecenia.append(
            f"Ustal datę {podstawa['od_kiedy']} (np. z ZPO, protokołu, "
            f"Portalu Informacyjnego Sądu)."
        )
    else:
        pozostalo = podstawa.get('pozostalo_dni', 0)
        # Korekta na margines pewności doręczenia
        pozostalo_skorygowane = pozostalo - margines_pewnosci

        if pozostalo_skorygowane <= margines_dni:
            status = 'ryzykowny'
            alerty.append(
                f"⚠ Termin upływa za {pozostalo} dni — wąski margines "
                f"(zalecane min. {margines_dni + margines_pewnosci} dni)."
            )
            zalecenia.append(
                'Wnieś pismo niezwłocznie — najpóźniej dzień przed upływem. '
                'Preferowana droga: portal sądowy lub e-PUAP (potwierdzenie '
                'natychmiastowe).'
            )
        elif sposob_doreczenia.upper() == 'NIEZNANY':
            status = 'wymaga_weryfikacji'
            alerty.append(
                'Sposób doręczenia nieustalony — pewność daty zdarzenia '
                'tylko 60%.'
            )
            zalecenia.append(
                'Zweryfikuj sposób doręczenia (ZPO, awizo, profil zaufany, '
                'portal informacyjny) — wpływa na pewność daty.'
            )
        else:
            status = 'pewny'

    # Dies a quo / dies ad quem
    dies_a_quo = None
    dies_ad_quem = None
    if data_zdarzenia is not None:
        d_zdarz = _parsuj_date(data_zdarzenia)
        # Dies a quo — pierwszy dzień bieżenia terminu (dzień następny po zdarzeniu)
        dies_a_quo = (d_zdarz + timedelta(days=1)).isoformat()
        # Dies ad quem — dzień upływu (po korekcie weekendowej)
        dies_ad_quem = podstawa.get('uplywa_dnia_roboczego')

    # Sprawdzenie: czy data wniesienia wypada w sobotę/niedzielę
    if data_wniesienia:
        d_wnies = _parsuj_date(data_wniesienia)
        if d_wnies.weekday() == 5:  # sobota
            alerty.append('Data wniesienia wypada w sobotę — '
                          'weryfikuj czy wnieść elektronicznie.')
        elif d_wnies.weekday() == 6:  # niedziela
            alerty.append('Data wniesienia wypada w niedzielę — '
                          'sąd nie pracuje, droga elektroniczna albo dzień następny.')

    # Specjalne ostrzeżenia dla niektórych profili
    if profil == 'skarga_konstytucyjna':
        zalecenia.append(
            'Skarga konstytucyjna wymaga adwokata/radcy prawnego (art. 48 '
            'ust. 1 ustawy o TK) oraz uprzedniego wykorzystania środków '
            'krajowych.'
        )
    elif profil == 'skarga_etpcz':
        zalecenia.append(
            'Skarga do ETPCz wymaga wyczerpania środków krajowych '
            '(art. 35 ust. 1 EKPC) — w tym kasacji do SN/NSA gdy dostępna.'
        )
    elif profil == 'skarga_o_wznowienie' and rezim == 'cywilny':
        zalecenia.append(
            'Skarga o wznowienie — sprawdź też 5-letni termin maksymalny '
            '(art. 408 KPC). Wniosek złożony po 5 latach jest niedopuszczalny.'
        )

    podstawa.update({
        'status': status,
        'pewnosc_pct': pewnosc_pct,
        'dies_a_quo': dies_a_quo,
        'dies_ad_quem': dies_ad_quem,
        'sposob_doreczenia': sposob_doreczenia.upper(),
        'sposob_doreczenia_opis': sposob_info['opis'],
        'alerty': alerty,
        'zalecenia_operatora': zalecenia,
    })
    return podstawa


def liczba_skonfigurowanych_terminow() -> int:
    """Zwraca liczbę zdefiniowanych konfiguracji termin × reżim."""
    return len(TERMINY_USTAWOWE)


# ============================================================================
# CLI
# ============================================================================

def cli():
    import argparse
    import json
    ap = argparse.ArgumentParser(
        description='DanacoAudit terminy — kalkulator terminów procesowych',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Przykłady:
  # Apelacja karna - czy zdąży
  python3 terminy.py --profil apelacja --rezim karny --zdarzenie 2026-04-15
  
  # Apelacja cywilna - sprawdzenie czy wniesiono w terminie
  python3 terminy.py --profil apelacja --rezim cywilny \\
                     --zdarzenie 2026-04-15 --wniesienie 2026-04-25
  
  # Lista wszystkich terminów w bazie
  python3 terminy.py --lista
"""
    )
    ap.add_argument('--profil', help='Profil pisma (apelacja/zazalenie/skarga_wsa/...)')
    ap.add_argument('--rezim', help='Reżim (karny/cywilny/administracyjny/...)')
    ap.add_argument('--zdarzenie', help='Data zdarzenia (YYYY-MM-DD)')
    ap.add_argument('--wniesienie', help='Data wniesienia (YYYY-MM-DD) - opcjonalna')
    ap.add_argument('--dzis', help='Override dzisiejszej daty (do testów)')
    ap.add_argument('--lista', action='store_true', help='Lista wszystkich terminów w bazie')
    ap.add_argument('--json', action='store_true', help='Wyjście JSON')
    args = ap.parse_args()
    
    if args.lista:
        print(f"\n{len(TERMINY_USTAWOWE)} terminów w bazie:\n")
        print(f"{'PROFIL':<22} {'REŻIM':<18} {'DNI':>4}  {'PODSTAWA'}")
        print('─' * 80)
        for (profil, rezim), spec in sorted(TERMINY_USTAWOWE.items()):
            if spec.get('miesiace'):
                termin_txt = f"{spec['miesiace']} mc"
            elif spec.get('dni') is None:
                termin_txt = "—"
            else:
                termin_txt = f"{spec['dni']} d"
            print(f"{profil:<22} {rezim:<18} {termin_txt:>6}  {spec['podstawa']}")
        print()
        return 0
    
    if not args.profil or not args.rezim:
        ap.error('Wymagane: --profil i --rezim (lub --lista)')
    
    try:
        wynik = sprawdz_termin(
            profil=args.profil,
            rezim=args.rezim,
            data_zdarzenia=args.zdarzenie,
            data_wniesienia=args.wniesienie,
            dzis=args.dzis,
        )
    except TerminError as e:
        print(f"\n✗ {e}", end='\n\n')
        return 2
    
    if args.json:
        print(json.dumps(wynik, ensure_ascii=False, indent=2, default=str))
        return 0
    
    print()
    if not wynik.get('znany'):
        print(f"  ⚠️  {wynik['uwaga']}")
        print()
        return 0
    
    status = "✅ OK" if wynik.get('ok') else "❌ PRZEKROCZONY"
    print(f"  Status:           {status}")
    print(f"  Profil + reżim:   {wynik['profil']} + {wynik['rezim']}")
    if wynik.get('termin_miesiace'):
        print(f"  Termin ustawowy:  {wynik['termin_miesiace']} mies.")
    elif wynik.get('termin_dni') is not None:
        print(f"  Termin ustawowy:  {wynik['termin_dni']} dni")
    else:
        print("  Termin ustawowy:  nietypowy (zob. uwagi)")
    print(f"  Podstawa:         {wynik['podstawa']}")
    print(f"  Liczony od:       {wynik['od_kiedy']}")
    if 'data_zdarzenia' in wynik:
        print(f"  Data zdarzenia:   {wynik['data_zdarzenia']}")
        print(f"  Upływa:           {wynik['uplywa_dnia']}", end='')
        if wynik.get('uplywa_dnia') != wynik.get('uplywa_dnia_roboczego'):
            print(f" (efektywnie {wynik['uplywa_dnia_roboczego']} - przesunięcie)")
        else:
            print()
    if wynik.get('pozostalo_dni') is not None:
        ikona = '⚠️ ' if wynik['pozostalo_dni'] <= 3 else '   '
        print(f"  {ikona} Pozostało:     {wynik['pozostalo_dni']} dni")
    if 'data_wniesienia' in wynik:
        ikona = '✅' if not wynik.get('przekroczony') else '❌'
        print(f"  {ikona} Wniesienie:    {wynik['data_wniesienia']}")
    if wynik.get('blokada'):
        print(f"\n  ❌ BLOKADA: {wynik['blokada']}")
    if wynik.get('ostrzezenie'):
        print(f"\n  ⚠️  {wynik['ostrzezenie']}")
    if wynik.get('uwagi'):
        print(f"\n  Uwaga:            {wynik['uwagi']}")
    print()
    return 0 if wynik.get('ok', True) else 2


if __name__ == '__main__':
    import sys
    sys.exit(cli())
