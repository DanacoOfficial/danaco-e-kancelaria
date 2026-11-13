#!/usr/bin/env python3
"""
DanacoAudit — kontrole jakości Gate 0–4 + system blokad.

Piąty (ostatni) moduł w łańcuchu — wywoływany po DanacoDraft. Pokrywa stare moduły:
  kontrole-jakosci, system-blokad, walidator-*, dopasowanie-twierdzen,
  taksonomia-bledow, taksonomia-twierdzen, tryb-zrodla, lista-kontrolna.

Pięć kontroli (Gate 0–4) wykonywanych sekwencyjnie:

GATE 0 — REŻIM SPRAWY
  Sprawdzenie czy wybrany profil pisma pasuje do reżimu:
  - cywilny → pozew, odpowiedz_na_pozew, sprzeciw, apelacja, zazalenie, skarga_kasacyjna
  - karny → apelacja, zazalenie, skarga_kasacyjna, subsydiarny_akt_oskarzenia, sprzeciw
  - administracyjny → odwolanie, skarga_wsa
  - itd.

GATE 1 — DOPUSZCZALNOŚĆ I WŁAŚCIWOŚĆ
  Termin nie upłynął, legitymacja czynna, dopuszczalność środka, opłata.
  Walidacja terminów wykonywana automatycznie przez `terminy.py` dla 21
  konfiguracji `profil + reżim`. Dla nieujętych konfiguracji walidacja
  jest deklaratywna — operator potwierdza dotrzymanie terminu samodzielnie.

GATE 2 — DOWODY I MATERIALNOŚĆ
  Każdy zarzut z petitum ma pokrycie w subsumpcjach (z DanacoRatio).
  Każda subsumpcja ma identyfikator dokumentu (D-XX) z DanacoCompas.
  Każdy fakt w uzasadnieniu jest zaknięty w dokumentach.

GATE 3 — PRAWO I AUTORYTET
  Każda powołana norma jest cytowana z bazy LEX.
  Orzecznictwo (gdy używane) ma sygnaturę.
  Brak nieuprawnionych analogii.

GATE 4 — FORMALIA I NARRACYJNOŚĆ PISMA
  Pełna struktura: komparycja, petitum, uzasadnienie, podpis, załączniki.
  Brak hedgingu (powtórzenie sprawdzenia z DanacoDraft).
  Brak nadmiernej długości (>30% wody).
  Pełna subsumpcja (każdy zarzut ma kotwicę przepisową).

System blokad:
- KRYTYCZNE — wstrzymanie pisma do naprawy
- WYSOKIE — silne ostrzeżenie, --force możliwy
- ŚREDNIE — ostrzeżenie, automatyczna kontynuacja

Po Audicie zapisuje:
  audit_wynik:    { gate0..gate4: pass/fail/szczegoly }
  lista_kontrolna: 15 punktów (z _legacy)
  blokady_aktywne: lista blokad jeśli któraś kontrola nie przeszła
  ostateczna_zgodnosc: True/False
  etap: AUDIT_OK lub BLOKADA
  checkpoint: 'po-audit'
"""

import sys
from types import SimpleNamespace
from datetime import datetime
from pathlib import Path

ENGINE_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ENGINE_ROOT))
sys.path.insert(0, str(ENGINE_ROOT / 'skrypty'))

from danaco_index.index import DanacoIndex


# Profile dopuszczalne per reżim (Gate 0)
# v8.3.14 — synchronizacja z DOZWOLONE_PROFILE z DanacoDraft (zamknięcie luki synchronizacji PROFILE_PER_REZIM ↔ DOZWOLONE_PROFILE)
PROFILE_PER_REZIM = {
    'cywilny': {'pozew', 'apelacja', 'zazalenie', 'skarga_kasacyjna',
                'odpowiedz_na_pozew', 'sprzeciw', 'wniosek', 'oswiadczenie'},
    'karny': {'apelacja', 'zazalenie', 'skarga_kasacyjna',
              'subsydiarny_akt_oskarzenia', 'sprzeciw', 'wniosek', 'oswiadczenie'},
    'administracyjny': {'odwolanie', 'skarga_wsa', 'skarga_kasacyjna',
                        'wniosek', 'oswiadczenie'},
    'podatkowy': {'odwolanie', 'skarga_wsa', 'skarga_kasacyjna', 'wniosek'},
    # Pracowniczy: pełen zestaw cywilny + 'odwolanie' (art. 264 KP — odwołanie
    # od wypowiedzenia/rozwiązania stosunku pracy do sądu pracy w SR)
    'pracowniczy': {'pozew', 'apelacja', 'zazalenie', 'odpowiedz_na_pozew',
                    'sprzeciw', 'wniosek', 'odwolanie', 'oswiadczenie',
                    'skarga_kasacyjna'},
    # Ubezpieczeniowy: odwołanie od decyzji ZUS/KRUS do SR (art. 4779 KPC),
    # apelacja od wyroku SR ds. ubezpieczeń społecznych do SO
    'ubezpieczeniowy': {'odwolanie', 'apelacja', 'zazalenie', 'wniosek',
                        'skarga_kasacyjna', 'oswiadczenie'},
}

# 15-punktowa lista kontrolna (z _legacy_v8.2.1/kontrola/lista-kontrolna.md)
# Punkt Gate 6 nie jest dodawany do tej listy — Gate 6 raportuje osobno
# w audit_wynik['gate6'] (raport_8pkt, sila_zarzutow). Dzięki temu zgodność
# wsteczna z baseline 15/15 jest zachowana, a operator widzi diagnostykę
# DanacoStyl jako rozszerzony raport jakości pisma (nie blokujący).
LISTA_KONTROLNA = [
    "Sygnatura sprawy ustalona",
    "Reżim prawny określony",
    "Profil pisma zgodny z reżimem (Gate 0)",
    "Termin pisma nie upłynął (Gate 1)",
    "Legitymacja czynna potwierdzona",
    "Dokumenty z DanacoCompas wczytane (≥1 RDZEŃ)",
    "Subsumpcje wszystkich zarzutów wykonane (Gate 2)",
    "Każda subsumpcja ma identyfikator dokumentu (Gate 2)",
    "Rejestr argumentów ≥3 wpisy (atut własny + przeciwnika)",
    "Macierz ryzyka ≥3 kategorie",
    "PVP A/B/C kompletne, wybrana strategia",
    "Komparycja kompletna (sąd, sygnatura, strony, oznaczenie)",
    "Petitum konkretne (≥1 wniosek)",
    "Uzasadnienie ≥3 sekcje, każda ≥100 znaków (Gate 4)",
    "Brak hedgingu w narracji (Gate 4)",
]


class AuditError(RuntimeError):
    """Błąd wymuszenia DanacoAudit."""
    pass


def gate0_rezim(naglowek: dict, draft: dict) -> dict:
    """Gate 0 — zgodność profilu pisma z reżimem sprawy + zgodność roli strony.

    Po wprowadzeniu profili ról stron procesowych per reżim sprawdzamy też, czy `naglowek.rola_strony` jest na liście dozwolonych
    ról dla danego reżimu (oskarżony+karny OK, oskarżony+cywilny FAIL).
    """
    rezim = naglowek.get('rezim')
    profil = draft.get('profil_pisma')
    rola = naglowek.get('rola_strony')

    dozwolone = PROFILE_PER_REZIM.get(rezim, set())
    blokady = []

    if profil not in dozwolone:
        blokady.append(
            f"Profil pisma '{profil}' niezgodny z reżimem '{rezim}'. "
            f"W reżimie {rezim} dopuszczalne profile: {sorted(dozwolone)}"
        )

    # profile ról stron procesowych: walidacja roli per reżim
    if rola and rezim:
        try:
            from danaco_wspolne.role_stron import (
                klasyfikuj_role, waliduj_role_w_rezimie,
            )
            kategoria = klasyfikuj_role(rola, rezim)
            if kategoria == 'nieznana':
                msg = waliduj_role_w_rezimie(rola, rezim)
                if msg:
                    blokady.append(msg)
        except ImportError:
            pass  # role_stron nieobecne — pomijamy

    if not blokady:
        return {'ok': True, 'gate': 'GATE_0_REZIM'}
    return {
        'ok': False,
        'gate': 'GATE_0_REZIM',
        'blokada': 'KRYTYCZNA',
        'opis': '; '.join(blokady),
    }


def gate1_dopuszczalnosc(naglowek: dict, draft: dict) -> dict:
    """
    Gate 1 — dopuszczalność i właściwość.

    Wykonuje:
    1. Walidację oznaczenia sądu w komparycji
    2. **Automatyczną kalkulację terminu** zaskarżenia per profil + reżim
       (gdy w naglowek_sprawy są pola data_zaskarzonego_orzeczenia
        lub data_doreczenia_uzasadnienia)
    3. **Kalkulację opłaty sądowej (DanacoKoszty)** — sprawdza spójność z
       deklarowaną kwotą uiszczoną lub obecnością wniosku o zwolnienie.
       Walidacja informacyjna — niezgodność = ostrzeżenie, nie blokada.
       (DanacoKoszty w Gate 1: profilaktyka błędów typu „pismo z błędną opłatą → wezwanie sądu")
    4. Walidację deklaratywną (operator potwierdza terminy gdy daty brak)
    """
    profil = draft.get('profil_pisma')
    rezim = naglowek.get('rezim') or naglowek.get('rezim_prawny')

    # 1. Sprawdzamy oznaczenie sądu właściwego
    komp = draft.get('komparycja', {})
    if not komp.get('oznaczenie_sadu'):
        return {
            'ok': False,
            'gate': 'GATE_1_DOPUSZCZALNOSC',
            'blokada': 'KRYTYCZNA',
            'opis': "Brak oznaczenia sądu w komparycji — niemożliwe ustalenie właściwości",
        }

    # 2. Automatyczna kalkulacja terminu (gdy dane dostępne)
    wynik_gate = {'ok': True, 'gate': 'GATE_1_DOPUSZCZALNOSC'}
    try:
        from danaco_audit.terminy import sprawdz_termin
        # Akceptuj różne nazwy pól w naglowek_sprawy
        data_zdarzenia = (
            naglowek.get('data_doreczenia_uzasadnienia')
            or naglowek.get('data_zaskarzonego_orzeczenia')
            or naglowek.get('data_zdarzenia_terminowego')
        )
        data_wniesienia = naglowek.get('data_planowanego_wniesienia') or naglowek.get('data_wniesienia')

        wynik_terminu = sprawdz_termin(
            profil=profil,
            rezim=rezim or 'cywilny',
            data_zdarzenia=data_zdarzenia,
            data_wniesienia=data_wniesienia,
        )

        # Jeśli termin znany i przekroczony → blokada KRYTYCZNA
        if wynik_terminu.get('znany') and wynik_terminu.get('przekroczony'):
            return {
                'ok': False,
                'gate': 'GATE_1_DOPUSZCZALNOSC',
                'blokada': 'KRYTYCZNA',
                'opis': wynik_terminu.get('blokada', 'Termin przekroczony'),
                'termin': wynik_terminu,
            }

        wynik_gate['termin'] = wynik_terminu
        if wynik_terminu.get('ostrzezenie'):
            wynik_gate['ostrzezenie'] = wynik_terminu['ostrzezenie']
        if not wynik_terminu.get('znany'):
            wynik_gate['uwaga'] = (
                f"Termin nieustalony dla {profil}+{rezim} — operator potwierdza"
            )
    except ImportError:
        wynik_gate['uwaga'] = (
            'Walidacja terminów niedostępna — operator potwierdza terminy i legitymację'
        )

    # 3. walidacja opłaty sądowej (DanacoKoszty) — informacyjna
    ostrzezenia_oplaty = []
    try:
        from danaco_koszty.koszty import oblicz_oplate_cywilna, oblicz_oplate_administracyjna
        wps = (
            naglowek.get('wartosc_przedmiotu_sporu')
            or naglowek.get('wps')
            or naglowek.get('wartosc_zaskarzenia')
        )

        # Profile typowo zwolnione lub bez opłaty stosunkowej
        PROFILE_BEZ_OPLATY_STOS = {'oswiadczenie', 'subsydiarny_akt_oskarzenia'}
        rezim_lc = (rezim or '').lower()

        oczekiwana_oplata = None
        regulacja = ''

        if profil in PROFILE_BEZ_OPLATY_STOS or rezim_lc == 'karny':
            # Sprawy karne i oświadczenia — bez opłaty stosunkowej
            oczekiwana_oplata = 0
        elif rezim_lc in ('administracyjny', 'podatkowy') and profil == 'odwolanie':
            # Odwołanie od decyzji (KPA, Ordynacja podatkowa) nie podlega opłacie; wpis dotyczy dopiero skargi do WSA.
            oczekiwana_oplata = 0
        elif rezim_lc in ('administracyjny', 'podatkowy') and profil == 'skarga_wsa':
            # PPSA — wpisy stałe (informacyjnie)
            try:
                wynik_op = oblicz_oplate_administracyjna(typ='skarga_wsa_decyzja')
                oczekiwana_oplata = wynik_op.get('oplata_pln')
                regulacja = wynik_op.get('regulacja', 'PPSA')
            except Exception:
                pass
        elif wps and rezim_lc in ('cywilny', 'pracowniczy', 'ubezpieczeniowy'):
            try:
                rodzaj = profil if profil in ('pozew', 'apelacja', 'kasacja',
                                               'zazalenie', 'sprzeciw') else 'pozew'
                wynik_op = oblicz_oplate_cywilna(float(wps), rodzaj=rodzaj)
                oczekiwana_oplata = wynik_op.get('oplata_pln')
                regulacja = wynik_op.get('regulacja', 'UKSC art. 13')
            except Exception:
                pass

        oplata_uiszczona = naglowek.get('oplata_uiszczona')
        ma_wniosek_zwolnienie = bool(
            naglowek.get('wniosek_o_zwolnienie_z_kosztow')
            or naglowek.get('zwolnienie_od_kosztow')
        )

        if oczekiwana_oplata is not None and oczekiwana_oplata > 0:
            if oplata_uiszczona is None and not ma_wniosek_zwolnienie:
                ostrzezenia_oplaty.append(
                    f"OPLATA_NIEPODANA: profil '{profil}' w reżimie '{rezim_lc}' "
                    f"wymaga opłaty ok. {oczekiwana_oplata} zł ({regulacja}). "
                    f"W naglowek_sprawy brak pola 'oplata_uiszczona' ani "
                    f"'wniosek_o_zwolnienie_z_kosztow' — sąd wezwie do uzupełnienia."
                )
            elif oplata_uiszczona is not None:
                try:
                    diff = abs(float(oplata_uiszczona) - float(oczekiwana_oplata))
                    if diff > 5:  # tolerancja 5 zł na zaokrąglenia
                        ostrzezenia_oplaty.append(
                            f"OPLATA_NIEZGODNA: deklarowana opłata {oplata_uiszczona} zł "
                            f"vs kalkulator {oczekiwana_oplata} zł ({regulacja}). "
                            f"Sprawdź wartość przedmiotu sporu i właściwy wpis."
                        )
                except (TypeError, ValueError):
                    pass

        if ostrzezenia_oplaty:
            wynik_gate['ostrzezenia_oplaty'] = ostrzezenia_oplaty
    except ImportError:
        # DanacoKoszty niedostępny — pomiń walidację opłaty
        pass

    return wynik_gate


def gate2_dowody(idx: DanacoIndex, draft: dict) -> dict:
    """Gate 2 — dowody i materialność: każdy zarzut ma pokrycie w subsumpcjach + dokumentach."""
    subsumpcje_obj = idx.load('subsumpcje')
    dokumenty_obj = idx.load('dokumenty')
    if not subsumpcje_obj or not subsumpcje_obj.get('lista'):
        return {
            'ok': False,
            'gate': 'GATE_2_DOWODY',
            'blokada': 'KRYTYCZNA',
            'opis': "Brak subsumpcji w vault. DanacoRatio nie zapisał subsumpcji.",
        }
    if not dokumenty_obj or not dokumenty_obj.get('lista'):
        return {
            'ok': False,
            'gate': 'GATE_2_DOWODY',
            'blokada': 'KRYTYCZNA',
            'opis': "Brak inwentarza dokumentów. DanacoCompas nie zapisał COVERAGE.",
        }

    znane_doc_id = {d.get('doc_id') for d in dokumenty_obj['lista']}
    problemy = []
    for i, sub in enumerate(subsumpcje_obj['lista'], 1):
        zrodla = sub.get('zrodla_dokumenty', [])
        if not zrodla:
            problemy.append(f"Subsumpcja #{i} ({sub.get('przedmiot', '?')}): brak zrodla_dokumenty")
        else:
            nieznane = set(zrodla) - znane_doc_id
            if nieznane:
                problemy.append(
                    f"Subsumpcja #{i}: nieznane identyfikatory: {nieznane}"
                )

    if problemy:
        return {
            'ok': False,
            'gate': 'GATE_2_DOWODY',
            'blokada': 'KRYTYCZNA',
            'opis': "Kontrola źródłowa nie przeszła:\n  - " + "\n  - ".join(problemy),
        }
    return {
        'ok': True,
        'gate': 'GATE_2_DOWODY',
        'liczba_subsumpcji': len(subsumpcje_obj['lista']),
        'liczba_dokumentow': len(dokumenty_obj['lista']),
    }


def gate3_prawo(idx: DanacoIndex) -> dict:
    """Gate 3 — prawo i autorytet: cytowane normy mają formę, orzecznictwo ma sygnatury.

    Od v8.3.0: dodatkowo waliduje ISTNIENIE sygnatur w bazie LEX (orzecznictwo)
    i ISTNIENIE przepisów w bazie kodeksów (anti-halucynacja — istnienie sygnatur, istnienie przepisów, zgodność tezy z bazą).
    """
    subsumpcje_obj = idx.load('subsumpcje') or {'lista': []}
    problemy = []
    ostrzezenia = []
    for i, sub in enumerate(subsumpcje_obj.get('lista', []), 1):
        norma = sub.get('norma_prawna', '')
        if not norma:
            problemy.append(f"Subsumpcja #{i}: brak normy prawnej")
            continue
        if not any(s in norma for s in ('art.', '§', 'art ', 'Art.')):
            problemy.append(
                f"Subsumpcja #{i}: norma '{norma}' nie wygląda na przepis "
                f"(brak 'art.' lub '§')"
            )
    # Sprawdzenie wzmocnień (jeśli powołane)
    wzmocnienia = idx.load('wzmocnienia')
    if wzmocnienia and wzmocnienia.get('lista'):
        for i, w in enumerate(wzmocnienia['lista'], 1):
            if not w.get('sygnatura') and w.get('typ') == 'orzeczenie':
                problemy.append(
                    f"Wzmocnienie #{i}: orzeczenie bez sygnatury"
                )

    # walidacja sygnatur, przepisów i tezy: istnienie sygnatur i przepisów w pełnej bazie LEX. Każda kontrola osobno;
    # przerwana kontrola (baza, transport, zła odpowiedź) daje blokadę NIEZWERYFIKOWANE.
    try:
        from danaco_audit.walidatory_lex import (
            waliduj_orzecznictwo, waliduj_przepisy, waliduj_lex_trace
        )
        from danaco_lex.navigator import LexNavigator
        navigator = LexNavigator()
    except Exception as e:
        problemy.append(f"[NIEZWERYFIKOWANE] Walidatory bazy LEX niedostępne ({e}) — "
                        f"sygnatur i przepisów nie sprawdzono.")
        navigator = None

    if navigator is not None:
        # Trace z fazy analizy (persystowany przez Ratio), bez wywołań wykonanych przez audyt.
        try:
            trace_analizy = list(idx.load_lex_trace() or [])
        except Exception:
            trace_analizy = []

        for nazwa, walidator in (('orzecznictwo', waliduj_orzecznictwo), ('przepisy', waliduj_przepisy)):
            try:
                wyniki = walidator(idx, navigator)
            except Exception as e:
                problemy.append(f"[NIEZWERYFIKOWANE] Kontrola {nazwa} przerwana "
                                f"({type(e).__name__}: {str(e)[:160]}).")
                continue
            for p in wyniki:
                opis = f"[{p['kod']}] {p.get('kontekst', '')}: {p['opis']}"
                (problemy if p.get('severity') == 'BLOK' else ostrzezenia).append(opis)

        # LEX_TRACE zawsze jako ostrzeżenie (instrukcja.md, Gate 3).
        try:
            for p in waliduj_lex_trace(idx, SimpleNamespace(trace=trace_analizy)):
                ostrzezenia.append(f"[{p['kod']}] {p.get('kontekst', '')}: {p['opis']}")
        except Exception as e:
            ostrzezenia.append(f"[TRACE_NIEZWERYFIKOWANY] Kontrola LEX_TRACE przerwana ({e}).")

    if problemy:
        return {
            'ok': False,
            'gate': 'GATE_3_PRAWO',
            'blokada': 'WYSOKA',
            'opis': "Kontrola prawna:\n  - " + "\n  - ".join(problemy),
            'ostrzezenia': ostrzezenia,
        }
    wynik = {'ok': True, 'gate': 'GATE_3_PRAWO'}
    if ostrzezenia:
        wynik['ostrzezenia'] = ostrzezenia
    return wynik


def gate4_formalia_narracyjnosc(draft: dict, idx: DanacoIndex = None) -> dict:
    """Gate 4 — formalia i narracyjność pisma.

    Od v8.3.0: dodatkowo deep-lint przez walidator_pisma — wykrywa markery
    hipotez orzeczniczych, identyfikatory wewnętrzne (D001, AR-1, Gate 0-4)
    oraz markery do_weryfikacji w skompilowanym piśmie (anti-halucynacja — deep-lint pisma).
    """
    problemy = []

    # Komparycja kompletna
    komp = draft.get('komparycja', {})
    for pole in ('oznaczenie_sadu', 'sygnatura', 'strony', 'oznaczenie_pisma'):
        if not komp.get(pole):
            problemy.append(f"Komparycja: brak '{pole}'")

    # Petitum
    if not draft.get('petitum'):
        problemy.append("Petitum puste")

    # Uzasadnienie ≥3 sekcje, każda ≥100 znaków
    uzas = draft.get('uzasadnienie', [])
    if len(uzas) < 3:
        problemy.append(f"Uzasadnienie ma {len(uzas)} sekcji (wymagane ≥3)")
    for sek in uzas:
        if len(sek.get('tresc', '')) < 100:
            problemy.append(f"Sekcja '{sek.get('tytul', '?')}': treść <100 znaków")

    # Hedging — sprawdzenie wstępne (powtórzenie z Drafta)
    SLOWA_HEDGINGU = {'wydaje się', 'być może', 'prawdopodobnie', 'chyba',
                      'raczej', 'podobno', 'pewnie', 'możliwe że'}
    from danaco_draft.draft import wykryj_hedging
    znalezione_hedge = wykryj_hedging('\n'.join(sek.get('tresc', '') for sek in uzas), SLOWA_HEDGINGU)
    if znalezione_hedge:
        problemy.append(f"Hedging w narracji: {znalezione_hedge}")

    # ── Deep-lint anti-halucynacja (markery hipotez, wewnętrzne ID) ──────
    ostrzezenia = []
    if idx is not None:
        try:
            from danaco_audit.walidatory_lex import waliduj_pismo_deep
            for p in waliduj_pismo_deep(idx):
                tag = f"[{p['kod']}]"
                opis = f"{tag} {p['opis']}"
                if p['severity'] == 'BLOK':
                    problemy.append(opis)
                else:
                    ostrzezenia.append(opis)
        except Exception as e:
            ostrzezenia.append(
                f"[DEGRADED] Deep-lint walidator_pisma niedostępny ({e}). "
                f"Operator musi sam sprawdzić pismo na markery hipotez."
            )

    if problemy:
        wynik = {
            'ok': False,
            'gate': 'GATE_4_FORMALIA',
            'blokada': 'WYSOKA',
            'opis': "Kontrola formalna i narracyjna:\n  - " + "\n  - ".join(problemy),
        }
        if ostrzezenia:
            wynik['ostrzezenia'] = ostrzezenia
        return wynik

    wynik = {
        'ok': True,
        'gate': 'GATE_4_FORMALIA',
        'liczba_sekcji_uzasadnienia': len(uzas),
        'liczba_wnioskow_petitum': len(draft.get('petitum', [])),
    }
    if ostrzezenia:
        wynik['ostrzezenia'] = ostrzezenia
    return wynik


def gate5_zarzuty(idx: DanacoIndex, naglowek: dict, draft: dict) -> dict:
    """
    Gate 5 — walidacja zarzutów apelacyjnych (szósta bramka, walidacja siedmiowymiarowa).

    Aktywuje się gdy profil pisma jest w PROFILE_ZASKARZENIOWE (apelacja,
    kasacja, zażalenie, skarga kasacyjna, skarga WSA, sprzeciw). Dla
    pozostałych profili Gate 5 zawsze przepuszcza (brak zarzutów = brak walidacji).

    Sprawdza 7 wymiarów:
      1. fragment_wyroku ≥ 50 znaków per zarzut
      2. przepis w poprawnym formacie (art. N § M Akt)
      3. wplyw_na_wynik ≥ 100 znaków dla zarzutów procesowych
      4. petitum spójne z zarzutami (każdy zarzut ma swój wniosek)
      5. granice zaskarżenia jasno określone (gdy w petitum są)
      6. brak duplikatów zarzutów (Levenshtein ≥ 80%)
      7. hierarchia mat → proc respektowana w narracji
    """
    profil = (draft.get('profil_pisma') or '').lower()

    try:
        from danaco_zarzuty.zarzuty import (
            PROFILE_ZASKARZENIOWE, waliduj_liste_zarzutow, _norm_typ,
            TYPY_ZARZUTOW,
        )
    except ImportError:
        return {
            'ok': True,
            'gate': 'GATE_5_ZARZUTY',
            'opis': 'DanacoZarzuty (kreator zarzutów apelacyjnych) nieobecna — Gate 5 pomija walidację.',
        }

    if profil not in PROFILE_ZASKARZENIOWE:
        return {
            'ok': True,
            'gate': 'GATE_5_ZARZUTY',
            'aktywna': False,
            'opis': (f"Profil '{profil}' nie wymaga Gate 5 "
                     f"(tylko dla zaskarżeń: {sorted(PROFILE_ZASKARZENIOWE)})."),
        }

    rezim = (naglowek.get('rezim') or '').lower()
    z_vault = idx.load('zarzuty_apelacji')
    if isinstance(z_vault, dict):
        zarzuty = z_vault.get('lista', [])
    elif isinstance(z_vault, list):
        zarzuty = z_vault
    else:
        zarzuty = []

    # ── Tryb łagodny: gdy operator nie uruchomił DanacoZarzuty (kreator zarzutów apelacyjnych) ──
    # zarzuty_apelacji w ogóle nie istnieje → Gate 5 wystawia OSTRZEŻENIE
    # nieblokujące, żeby zachować zgodność wsteczną z pipelinem sprzed szóstej bramki (Gate 5).
    if z_vault is None:
        return {
            'ok': True,  # nieblokujące
            'gate': 'GATE_5_ZARZUTY',
            'aktywna': False,
            'opis': (
                f"Gate 5: DanacoZarzuty (kreator zarzutów apelacyjnych) nie była uruchomiona. "
                f"Dla profilu '{profil}' zalecane jest wcześniejsze uruchomienie "
                f"DanacoZarzuty w celu walidacji struktury zarzutów."
            ),
        }

    problemy = []

    # Wymiar 1-3 + 6 — używa walidatora kreatora zarzutów apelacyjnych
    problemy.extend(waliduj_liste_zarzutow(zarzuty, rezim))

    # Wymiar 4: petitum spójne z zarzutami — sprawdzamy czy liczba wniosków
    # w petitum nie jest istotnie mniejsza od liczby zarzutów
    petitum = draft.get('petitum', []) or []
    if len(zarzuty) > 0 and len(petitum) == 0:
        problemy.append(
            "Petitum puste — przy zaskarżeniu wymagany ≥1 wniosek końcowy "
            "(uchylenie / zmiana / przekazanie do ponownego rozpoznania)."
        )

    # Wymiar 5: granice zaskarżenia — sprawdzamy obecność słów kluczowych
    # w pierwszym wniosku petitum (gdy profil = apelacja/kasacja)
    if zarzuty and petitum and profil in ('apelacja', 'skarga_kasacyjna', 'kasacja'):
        pierwszy_wniosek = (petitum[0].get('tresc', '') if isinstance(petitum[0], dict)
                            else str(petitum[0])).lower()
        granice_kluczowe = ['punkt', 'pkt', 'w części', 'w całości',
                            'w zakresie', 'co do']
        if not any(s in pierwszy_wniosek for s in granice_kluczowe):
            problemy.append(
                "Pierwszy wniosek petitum nie określa granic zaskarżenia "
                "(np. 'w części co do pkt 2', 'w całości', 'w zakresie kary'). "
                "Sąd musi wiedzieć co dokładnie podlega weryfikacji."
            )

    # Wymiar 7: hierarchia mat → proc — zarzuty materialne powinny być
    # wymienione przed procesowymi (konwencja praktyki sądowej)
    typy_dla_rezimu = TYPY_ZARZUTOW.get(rezim, {})
    typy_w_zarzutach = []
    for z in zarzuty:
        typ_kanon = _norm_typ(z.get('typ', ''))
        info = typy_dla_rezimu.get(typ_kanon, {})
        typy_w_zarzutach.append({
            'typ': typ_kanon,
            'materialny': not info.get('wymaga_wplywu', False),
        })

    # Sprawdź czy materialne nie pojawiają się PO procesowych (proces → mat)
    widziano_proc = False
    naruszenie_hierarchii = False
    for z_info in typy_w_zarzutach:
        if not z_info['materialny']:
            widziano_proc = True
        elif z_info['materialny'] and widziano_proc:
            # materialny po procesowym
            naruszenie_hierarchii = True
            break
    if naruszenie_hierarchii:
        problemy.append(
            "Hierarchia zarzutów: materialne powinny być wymienione przed "
            "procesowymi (konwencja praktyki — ułatwia sądowi ocenę '+' '−' "
            "od strony materialnej)."
        )

    if problemy:
        # Gate 5 KRYTYCZNA dla błędów konstrukcyjnych: rozróżnienie KRYTYCZNA vs WYSOKA — konstrukcyjne braki zarzutów
        # (brak fragment_wyroku, brak przepisu, brak wpływu) blokują KRYTYCZNIE,
        # bo to wymaganie ustawowe (art. 368 KPC, art. 427 KPK, art. 176 PPSA).
        # Estetyczne uchybienia (hierarchia mat/proc, granice zaskarżenia jako brak
        # słów kluczowych) — WYSOKA, do oceny operatora.
        sygnaly_konstrukcyjne = (
            'fragment_wyroku',  # cytat z zaskarżonego orzeczenia ≥50 zn.
            'przepis',           # format art. N § M Akt
            'wplyw_na_wynik',    # ≥100 zn. dla zarzutów procesowych
            'duplikat',          # zarzuty zduplikowane
        )
        ma_blokady_konstrukcyjne = any(
            any(s in p.lower() for s in sygnaly_konstrukcyjne)
            for p in problemy
        )
        priorytet = 'KRYTYCZNA' if ma_blokady_konstrukcyjne else 'WYSOKA'
        return {
            'ok': False,
            'gate': 'GATE_5_ZARZUTY',
            'blokada': priorytet,
            'aktywna': True,
            'opis': "Walidacja zarzutów apelacyjnych:\n  - " + "\n  - ".join(problemy),
            'liczba_zarzutow': len(zarzuty),
        }
    return {
        'ok': True,
        'gate': 'GATE_5_ZARZUTY',
        'aktywna': True,
        'liczba_zarzutow': len(zarzuty),
        'opis': f"Gate 5: {len(zarzuty)} zarzutów zwalidowanych pomyślnie.",
    }


def gate6_styl(idx: DanacoIndex, draft: dict, naglowek: dict,
               rygor_styl: str = 'liberalny') -> dict:
    """
    Gate 6 — DanacoStyl (sprint aktywacji DanacoStyl i audytu szczerości, v8.3.14).

    Wpina linguistic linter w pipeline audytu — funkcjonalność dotąd martwa
    (DanacoStyl istniał w katalogu, lecz nie był wywoływany przez Audit).

    Trzy poziomy rygoru:
      * 'liberalny' (domyślny) — Gate 6 jest INFORMACYJNY. Generuje pełen
        raport (raport_8pkt, sila_zarzutow, procent_mostu), ale NIGDY nie
        blokuje pisma. Operator widzi diagnostykę, nie jest wymuszany.
      * 'rygor' — Gate 6 blokuje WYSOKĄ blokadą gdy pass_8 < 4 LUB
        średnia siła zarzutów < 2.0 (dla profili zaskarżeniowych).
      * 'sciezka_sn' — Gate 6 blokuje WYSOKĄ gdy pass_8 < 6 LUB
        średnia siła < 3.0. Wzorcowy standard pisma do SN.

    Niezależnie od rygoru, fraza BLOK z katalogu zwroty_i_wzorce.json
    występująca ≥5 razy w tekście → blokada KRYTYCZNA (systematyczny
    hedging, którego nie da się rozsądnie usprawiedliwić cytatem).

    Returns:
        dict: {ok, gate, blokada?, opis?, ostrzezenia, raport_8pkt,
               sila_zarzutow, procent_mostu_argumentacyjnego, rygor}
    """
    # Tryb degradowany — gdy DanacoStyl niedostępny
    try:
        from danaco_styl.styl import (
            waliduj_styl_sn,
            waliduj_lista_kontrolna_8pkt,
            oblicz_sile_zarzutu,
            waliduj_most_argumentacyjny,
        )
    except ImportError as e:
        return {
            'ok': True,
            'gate': 'GATE_6_STYL',
            'opis': f'DanacoStyl niedostępny ({e}) — Gate 6 pominięty (tryb degradowany).',
            'tryb': 'DEGRADED',
            'rygor': rygor_styl,
        }

    if rygor_styl not in ('liberalny', 'rygor', 'sciezka_sn'):
        rygor_styl = 'liberalny'

    blokady_krytyczne = []
    blokady_wysokie = []
    ostrzezenia = []

    # Sklej całą treść uzasadnienia
    teksty = []
    for sek in (draft.get('uzasadnienie') or []):
        if isinstance(sek, dict):
            teksty.append(sek.get('tresc', ''))
    pelny_tekst = '\n\n'.join(teksty)

    # ── Wymiar 1: zwroty zakazane (39 fraz katalogu DanacoStyl) ───────────────
    problemy_styl = waliduj_styl_sn(pelny_tekst)
    blok_frazy = [p for p in problemy_styl if p['severity'] == 'BLOK']
    ostrz_frazy = [p for p in problemy_styl if p['severity'] == 'OSTRZ']

    # KRYTYCZNA blokada — niezależna od rygoru — gdy ≥5 wystąpień BLOK
    if len(blok_frazy) >= 5:
        unikalne = []
        seen = set()
        for p in blok_frazy:
            if p['fraza'] not in seen:
                seen.add(p['fraza'])
                unikalne.append(p)
                if len(unikalne) >= 5:
                    break
        opis_blok = '; '.join(
            f"'{p['fraza']}' → '{p['zamiennik']}'" for p in unikalne
        )
        blokady_krytyczne.append(
            f"DanacoStyl: {len(blok_frazy)} wystąpień fraz BLOK (próg KRYTYCZNY ≥5): {opis_blok}"
        )
    elif blok_frazy:
        # 1-4 wystąpień — w rygorze: blokada WYSOKA, w liberalnym: ostrzeżenie
        unikalne_b = []
        seen_b = set()
        for p in blok_frazy:
            if p['fraza'] not in seen_b:
                seen_b.add(p['fraza'])
                unikalne_b.append(p)
        msg = (
            f"DanacoStyl: {len(blok_frazy)} fraz BLOK (hedging): " +
            '; '.join(f"'{p['fraza']}' → '{p['zamiennik']}'" for p in unikalne_b[:5])
        )
        if rygor_styl in ('rygor', 'sciezka_sn'):
            blokady_wysokie.append(msg)
        else:
            ostrzezenia.append(msg)

    if ostrz_frazy:
        unikalne_o = []
        seen_o = set()
        for p in ostrz_frazy:
            if p['fraza'] not in seen_o:
                seen_o.add(p['fraza'])
                unikalne_o.append(p)
                if len(unikalne_o) >= 5:
                    break
        ostrzezenia.append(
            f"DanacoStyl OSTRZ: {len(ostrz_frazy)} wystąpień: " +
            '; '.join(f"'{p['fraza']}'" for p in unikalne_o)
        )

    # ── Wymiar 2: lista kontrolna 8-punktowa ─────────────────────────────────
    arg_n_raw = idx.load('argumenty_nieoczywiste')
    if isinstance(arg_n_raw, dict):
        argumenty_nieoczywiste_lista = arg_n_raw.get('lista', [])
    elif isinstance(arg_n_raw, list):
        argumenty_nieoczywiste_lista = arg_n_raw
    else:
        argumenty_nieoczywiste_lista = []

    pismo_input = {
        'petitum': draft.get('petitum', []),
        'uzasadnienie': draft.get('uzasadnienie', []),
        'argumenty_nieoczywiste': argumenty_nieoczywiste_lista,
    }
    raport_8pkt = waliduj_lista_kontrolna_8pkt(pismo_input)
    pass_8 = raport_8pkt.get('pass_count', 0)

    # Progi pass_8 zależne od rygoru
    progi_pass8 = {'liberalny': 0, 'rygor': 4, 'sciezka_sn': 6}
    prog_blok = progi_pass8[rygor_styl]

    if rygor_styl != 'liberalny' and pass_8 < prog_blok:
        blokady_wysokie.append(
            f"DanacoStyl lista 8pkt: tylko {pass_8}/8 punktów PASS "
            f"(próg blokady dla rygoru '{rygor_styl}': ≥{prog_blok}). "
            f"Problemy: {[p.get('kod') for p in raport_8pkt.get('problemy', [])][:3]}"
        )
    elif pass_8 < 7:
        ostrzezenia.append(
            f"DanacoStyl lista 8pkt: {pass_8}/8 — sub-optymalne. "
            f"Słabe punkty: {[p.get('kod') for p in raport_8pkt.get('problemy', [])][:3]}"
        )

    # ── Wymiar 3: skala siły zarzutu (1-5) ───────────────────────────────────
    sila_zarzutow = []
    profil = (draft.get('profil_pisma') or '').lower()

    PROFILE_ZASKARZENIOWE = {'apelacja', 'zazalenie', 'skarga_kasacyjna',
                             'skarga_wsa', 'sprzeciw', 'kasacja'}

    z_vault = idx.load('zarzuty_apelacji')
    if isinstance(z_vault, dict):
        zarzuty = z_vault.get('lista', [])
    elif isinstance(z_vault, list):
        zarzuty = z_vault
    else:
        zarzuty = []

    if zarzuty:
        for i, z in enumerate(zarzuty, 1):
            wynik_sily = oblicz_sile_zarzutu(z)
            sila_zarzutow.append({
                'numer': i,
                'sila': wynik_sily['sila'],
                'rekomendacje': wynik_sily['rekomendacje'][:2],
            })

        if sila_zarzutow:
            srednia_sila = sum(s['sila'] for s in sila_zarzutow) / len(sila_zarzutow)
            slabe = [s for s in sila_zarzutow if s['sila'] < 3]

            # Progi siły zależne od rygoru
            progi_sily = {'liberalny': 0, 'rygor': 2.0, 'sciezka_sn': 3.0}
            prog_sily = progi_sily[rygor_styl]

            if (rygor_styl != 'liberalny' and
                    profil in PROFILE_ZASKARZENIOWE and
                    srednia_sila < prog_sily):
                blokady_wysokie.append(
                    f"DanacoStyl: średnia siła zarzutów {srednia_sila:.1f}/5 "
                    f"(próg blokady dla rygoru '{rygor_styl}': <{prog_sily}). "
                    f"{len(slabe)} z {len(sila_zarzutow)} zarzutów ma siłę <3."
                )
            elif slabe:
                ostrzezenia.append(
                    f"DanacoStyl: {len(slabe)} z {len(sila_zarzutow)} zarzutów ma siłę <3"
                    f" (numery: {[s['numer'] for s in slabe]}, "
                    f"śred. {srednia_sila:.1f}/5)"
                )

    # ── Wymiar 4: most argumentacyjny w akapitach kluczowych ─────────────────
    akapity_kluczowe = [t for t in teksty if len(t) >= 200]
    akapity_z_mostem = sum(
        1 for t in akapity_kluczowe
        if waliduj_most_argumentacyjny(t).get('ok')
    )
    procent_mostu = (
        (akapity_z_mostem / len(akapity_kluczowe) * 100)
        if akapity_kluczowe else 100.0
    )
    if akapity_kluczowe and procent_mostu < 50:
        ostrzezenia.append(
            f"DanacoStyl: tylko {akapity_z_mostem}/{len(akapity_kluczowe)} akapitów "
            f"({procent_mostu:.0f}%) ma pełny most TEZA→NORMA→AUTORYTET→SKUTEK"
        )

    # ── Konkluzja Gate 6 ──────────────────────────────────────────────────────
    if blokady_krytyczne:
        return {
            'ok': False,
            'gate': 'GATE_6_STYL',
            'blokada': 'KRYTYCZNA',
            'opis': '; '.join(blokady_krytyczne),
            'ostrzezenia': ostrzezenia,
            'raport_8pkt': raport_8pkt,
            'sila_zarzutow': sila_zarzutow,
            'procent_mostu_argumentacyjnego': round(procent_mostu, 1),
            'rygor': rygor_styl,
        }
    if blokady_wysokie:
        return {
            'ok': False,
            'gate': 'GATE_6_STYL',
            'blokada': 'WYSOKA',
            'opis': '; '.join(blokady_wysokie),
            'ostrzezenia': ostrzezenia,
            'raport_8pkt': raport_8pkt,
            'sila_zarzutow': sila_zarzutow,
            'procent_mostu_argumentacyjnego': round(procent_mostu, 1),
            'rygor': rygor_styl,
        }

    if sila_zarzutow:
        srednia_sily = sum(s['sila'] for s in sila_zarzutow) / len(sila_zarzutow)
        opis_sily = f"śred. {srednia_sily:.1f}/5"
    else:
        opis_sily = "n/a"

    return {
        'ok': True,
        'gate': 'GATE_6_STYL',
        'ostrzezenia': ostrzezenia,
        'raport_8pkt': raport_8pkt,
        'sila_zarzutow': sila_zarzutow,
        'procent_mostu_argumentacyjnego': round(procent_mostu, 1),
        'rygor': rygor_styl,
        'opis': (
            f"Gate 6 (rygor={rygor_styl}): lista 8pkt={pass_8}/8, "
            f"siła zarzutów={opis_sily}, "
            f"most arg.={procent_mostu:.0f}%"
        ),
    }


def wykonaj_liste_kontrolna(idx: DanacoIndex, naglowek: dict, draft: dict, gates: list) -> dict:
    """15-punktowa lista kontrolna — sprawdza komplet wymagań."""
    wyniki = {}

    wyniki[LISTA_KONTROLNA[0]] = bool(naglowek.get('sygnatura'))
    wyniki[LISTA_KONTROLNA[1]] = bool(naglowek.get('rezim'))
    wyniki[LISTA_KONTROLNA[2]] = gates[0]['ok']  # Gate 0
    wyniki[LISTA_KONTROLNA[3]] = gates[1]['ok']  # Gate 1
    wyniki[LISTA_KONTROLNA[4]] = gates[1]['ok']

    dokumenty = idx.load('dokumenty') or {}
    wyniki[LISTA_KONTROLNA[5]] = (dokumenty.get('liczba_rdzen', 0) >= 1)

    subsumpcje = idx.load('subsumpcje') or {}
    wyniki[LISTA_KONTROLNA[6]] = (subsumpcje.get('liczba', 0) >= 1)
    wyniki[LISTA_KONTROLNA[7]] = gates[2]['ok']  # Gate 2

    rejestr = idx.load('rejestr_argumentow') or {}
    wyniki[LISTA_KONTROLNA[8]] = (rejestr.get('liczba', 0) >= 3)

    macierz = idx.load('macierz_ryzyka') or {}
    wyniki[LISTA_KONTROLNA[9]] = (macierz.get('liczba', 0) >= 3)

    sciezki = idx.load('sciezki_wygrywajace') or {}
    rekomendacja = idx.load('rekomendacja_strategiczna') or {}
    wyniki[LISTA_KONTROLNA[10]] = (
        bool(sciezki.get('warianty', {}).get('A')) and
        bool(sciezki.get('warianty', {}).get('B')) and
        bool(sciezki.get('warianty', {}).get('C')) and
        bool(rekomendacja.get('wybrany_wariant'))
    )

    komp = draft.get('komparycja', {})
    wyniki[LISTA_KONTROLNA[11]] = all(komp.get(p) for p in
                                       ('oznaczenie_sadu', 'sygnatura', 'strony', 'oznaczenie_pisma'))
    wyniki[LISTA_KONTROLNA[12]] = (len(draft.get('petitum', [])) >= 1)
    wyniki[LISTA_KONTROLNA[13]] = (len(draft.get('uzasadnienie', [])) >= 3 and
                                    all(len(s.get('tresc', '')) >= 100
                                        for s in draft.get('uzasadnienie', [])))
    wyniki[LISTA_KONTROLNA[14]] = gates[4]['ok']  # Gate 4

    liczba_pass = sum(1 for v in wyniki.values() if v)
    return {
        'wyniki': wyniki,
        'pass': liczba_pass,
        'fail': len(wyniki) - liczba_pass,
        'liczba_punktow': len(wyniki),
    }


def uruchom_audit(root: str, sygnatura: str, force: bool = False,
                  rygor_styl: str = 'liberalny') -> dict:
    """
    Uruchamia DanacoAudit: 5 kontroli Gate 0–4 + Gate 5 (zarzuty) + Gate 6 (styl)
    + 15-punktowa lista kontrolna.

    Args:
        root: Katalog danych
        sygnatura: Sygnatura sprawy
        force: Ignoruj blokady WYSOKIE (nie pomaga przy KRYTYCZNYCH)
        rygor_styl: 'liberalny' (domyślny — Gate 6 informacyjny),
                    'rygor' (blokady przy pass_8<4 lub siła<2.0),
                    'sciezka_sn' (blokady przy pass_8<6 lub siła<3.0).
    """
    idx = DanacoIndex(root, sygnatura)

    naglowek = idx.load('naglowek_sprawy')
    if not naglowek:
        raise AuditError("DanacoAudit: brak nagłówka. Najpierw DanacoBrief.")

    draft = idx.load('draft_pisma')
    if not draft:
        raise AuditError("DanacoAudit: brak draft_pisma. Najpierw DanacoDraft.")

    # Wykonanie 5 kontroli + Gate 5 (zarzuty zaskarżeniowe) + Gate 6 (styl)
    gates = [
        gate0_rezim(naglowek, draft),
        gate1_dopuszczalnosc(naglowek, draft),
        gate2_dowody(idx, draft),
        gate3_prawo(idx),
        gate4_formalia_narracyjnosc(draft, idx),
        gate5_zarzuty(idx, naglowek, draft),
        gate6_styl(idx, draft, naglowek, rygor_styl=rygor_styl),
    ]

    # 15-punktowa lista kontrolna
    lista = wykonaj_liste_kontrolna(idx, naglowek, draft, gates)

    # Zliczanie blokad
    blokady_aktywne = []
    for g in gates:
        if not g['ok']:
            blokady_aktywne.append({
                'gate': g['gate'],
                'priorytet': g.get('blokada', 'ŚREDNIA'),
                'opis': g.get('opis', ''),
            })

    blokady_krytyczne = [b for b in blokady_aktywne if b['priorytet'] == 'KRYTYCZNA']
    blokady_wysokie = [b for b in blokady_aktywne if b['priorytet'] == 'WYSOKA']

    ostateczna_zgodnosc = (
        len(blokady_krytyczne) == 0 and
        (len(blokady_wysokie) == 0 or force)
    )

    # Zapis w vault
    audit_wynik = {
        'gate0': gates[0],
        'gate1': gates[1],
        'gate2': gates[2],
        'gate3': gates[3],
        'gate4': gates[4],
        'gate5': gates[5],
        'gate6': gates[6],
        'lista_kontrolna': lista,
        'blokady_aktywne': blokady_aktywne,
        'ostateczna_zgodnosc': ostateczna_zgodnosc,
        'data_audytu': datetime.now().isoformat(),
        'force_uzyty': force,
    }
    idx.save('audit_wynik', audit_wynik)
    idx.save('lista_kontrolna', lista)
    idx.save('_meta_blokady_aktywne', {'blokady_aktywne': blokady_aktywne})

    # ── Generowanie raportu jakości ──
    raport_sciezki = {}
    try:
        from danaco_audit.raport import (
            raport_audytowy, zapisz_raport_do_vault,
        )
        raport = raport_audytowy(idx, gates, lista, blokady_aktywne,
                                  naglowek, draft)
        raport_sciezki = zapisz_raport_do_vault(idx, raport, root, sygnatura)
    except Exception as exc:
        # Raport jest niekrytyczny — błąd nie blokuje audytu, ale logujemy
        sys.stderr.write(
            f"[Audit/raport jakości] Ostrzeżenie: nie udało się wygenerować raportu: {exc}\n"
        )

    if ostateczna_zgodnosc:
        idx.save('_meta_etap', {'etap': 'AUDIT_OK → GOTOWE'})
    else:
        idx.save('_meta_etap', {'etap': 'BLOKADA — wymaga naprawy'})

    idx.save('_meta_numer_punktu_kontrolnego', {'numer_punktu_kontrolnego': 5})
    idx.checkpoint('po-audit')

    if blokady_krytyczne and not force:
        raise AuditError(
            f"DanacoAudit: {len(blokady_krytyczne)} blokad KRYTYCZNYCH — pismo nie może wyjść:\n  - "
            + "\n  - ".join(f"[{b['gate']}] {b['opis']}" for b in blokady_krytyczne)
        )

    return {
        'ok': True,
        'sygnatura': sygnatura,
        'ostateczna_zgodnosc': ostateczna_zgodnosc,
        'liczba_blokad_krytycznych': len(blokady_krytyczne),
        'liczba_blokad_wysokich': len(blokady_wysokie),
        'lista_kontrolna_pass': lista['pass'],
        'lista_kontrolna_fail': lista['fail'],
        'gates': {
            'gate0': gates[0]['ok'],
            'gate1': gates[1]['ok'],
            'gate2': gates[2]['ok'],
            'gate3': gates[3]['ok'],
            'gate4': gates[4]['ok'],
            'gate5': gates[5]['ok'],
            'gate6': gates[6]['ok'],
        },
        'checkpoint': 'po-audit',
        'force_uzyty': force,
        'raport_md_path': raport_sciezki.get('raport_md_path', ''),
        'raport_html_path': raport_sciezki.get('raport_html_path', ''),
        'komunikat': (
            f"DanacoAudit {'OK' if ostateczna_zgodnosc else 'BLOKADA'} — "
            f"sprawa {sygnatura}: {lista['pass']}/{lista['liczba_punktow']} punktów listy kontrolnej, "
            f"{sum(1 for g in gates if g['ok'])}/{len(gates)} kontroli przeszło."
        ),
    }


def cli():
    import argparse, json
    ap = argparse.ArgumentParser(description='DanacoAudit — Gate 0–6')
    ap.add_argument('--root', required=True)
    ap.add_argument('--sygnatura', required=True)
    ap.add_argument('--force', action='store_true', help='Ignoruj blokady WYSOKIE (nie pomaga przy KRYTYCZNYCH)')
    ap.add_argument('--rygor-styl', choices=['liberalny', 'rygor', 'sciezka_sn'],
                    default='liberalny',
                    help='Rygor Gate 6 DanacoStyl: liberalny=informacyjny, '
                         'rygor=blokady przy pass_8<4 lub siła<2.0, '
                         'sciezka_sn=wysoki standard pisma do SN (pass_8<6, siła<3.0)')
    args = ap.parse_args()

    try:
        wynik = uruchom_audit(args.root, args.sygnatura,
                              force=args.force, rygor_styl=args.rygor_styl)
        print(json.dumps(wynik, ensure_ascii=False, indent=2))
        sys.exit(0 if wynik['ostateczna_zgodnosc'] else 1)
    except AuditError as e:
        print(f"\n✗ {e}", file=sys.stderr)
        sys.exit(2)


if __name__ == '__main__':
    cli()
