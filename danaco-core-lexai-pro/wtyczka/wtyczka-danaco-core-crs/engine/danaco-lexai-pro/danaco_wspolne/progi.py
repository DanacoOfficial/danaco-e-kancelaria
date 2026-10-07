"""
danaco_wspolne/progi.py — jedno źródło prawdy dla progów liczbowych (D4)
========================================================================

Progi wymuszane przez warstwę agentową MUSZĄ pochodzić z tego samego miejsca,
co progi egzekwowane przez walidatory modułów silnika. Wcześniej każdy agent
trzymał własne literały (np. 3/5/1/0 w Agent-3, ≥18 w Agent-2, 7/7 w Agent-9),
co groziło driftem względem walidatorów (waliduj_pokrycie_lex, diagnostyka).

Tutaj definiujemy progi raz; kontrakty agentów i — docelowo — walidatory
konsumują te same stałe. Zmiana progu = zmiana w jednym pliku.
"""
from __future__ import annotations

# ── Agent-2 Dekonstrukcyjny — sześć wymiarów, min. znalezisk ────────────────
DEKONSTRUKCJA = {
    'min_znalezisk_per_wymiar': 3,
    'min_znalezisk_lacznie': 18,   # 6 wymiarów × 3
    'liczba_wymiarow': 6,
}

# ── Agent-3 Nawigator LEX — progi wywołań nawigatora per rygor ───────────────
# Kolejność metod: pokaz_artykul / wzmocnij / znajdz_linie / pokaz_komentarz
LEX_PER_RYGOR = {
    'liberalny':  {'pokaz_artykul': 3,  'wzmocnij': 5,  'znajdz_linie': 1, 'pokaz_komentarz': 0},
    'rygor':      {'pokaz_artykul': 5,  'wzmocnij': 10, 'znajdz_linie': 3, 'pokaz_komentarz': 2},
    'sciezka_sn': {'pokaz_artykul': 10, 'wzmocnij': 20, 'znajdz_linie': 5, 'pokaz_komentarz': 4},
}

# ── Agent-1 Konstruktywny — inwentaryzacja akt ──────────────────────────────
KONSTRUKCJA = {
    'min_faktow_zidentyfikowanych': 30,
    'min_dowodow_powiazanych': 15,
    'min_korelacji_krossdok': 5,
}

# ── Agent-4 Subsument Klasyczny ─────────────────────────────────────────────
SUBSUMPCJA_KLASYCZNA = {
    'min_elementow_kotwicy': 5,        # norma + próg uznania + fakt + dowód + skutek
    'min_wariantow_pvp': 3,            # A/B/C
    'min_kandydatow_armaty': 1,
}

# ── Agent-5 Subsument Kreatywny — sześć wymiarów argumentacji nieoczywistej ──
SUBSUMPCJA_KREATYWNA = {
    'min_propozycji_per_wymiar': 2,
    'min_propozycji_lacznie': 12,      # liberalny / rygor
    'min_propozycji_sciezka_sn': 20,   # sciezka_sn
    'liczba_wymiarow': 6,
}

# ── Agent-6 Contra — macierz kontrargumentów ────────────────────────────────
CONTRA = {
    'min_kontrargumentow': 6,          # 6 wymiarów ataku
    'min_pozycji_macierzy_ryzyka': 3,
}

# ── Test selekcji (DanacoFlow, DanacoSubsumpcja) — liczba to PODŁOGA, bramką jest TRAFNOŚĆ ──
# Wcześniej bramką była objętość (≥12 propozycji flow; liczba kandydatów armaty).
# To premiowało wolumen, nie myślenie. Teraz liczby zostają jako podłoga przeciw
# lenistwu, ale PRZEJŚCIE wymaga wskazania tych nielicznych pozycji, które realnie
# zmieniają wynik — z uzasadnieniem każdej i uzasadnieniem, czemu reszta to rezerwa.
# Sekcja niesie wtedy: {..., decydujace: [{ref, uzasadnienie}, ...], rezerwa_uzasadnienie}.
SELEKCJA = {
    'min_decydujacych': 2,                  # wskaż ≥ 2 pozycje realnie zmieniające wynik
    'min_uzasadnienie_decyzji_znakow': 40,  # każda z uzasadnieniem (czemu zmienia wynik)
}

# ── Agent-7 Konspektor — brief pisma ────────────────────────────────────────
KONSPEKT = {
    'liczba_elementow_konstytutywnych': 11,
}

# ── Agent-9 Audytor — bramki Gate 0–9 ───────────────────────────────────────
AUDYT = {
    'liczba_bramek_audytu': 10,          # Gate 0–9
    'wymagane_pass_dla_dopuszczenia': 10, # fail-closed: wszystkie muszą przejść
}


# ── DanacoSubsumpcja — siedmiowarstwowa diagnostyka (progi subsumpcji/argumentacji) ──
RATIO_DIAGNOSTYKA = {
    'min_faktow_rekonstrukcja': 30,
    'min_norm_oczywistych_per_teza': 5,
    'min_norm_nieoczywistych_per_teza': 3,
    'min_kontrargumentow_per_teza': 3,
    'max_kandydatow_armaty_glownej': 2,   # 1–2 głównych argumentów zwycięskich
    'min_kandydatow_armaty_glownej': 1,
}


# ── DanacoTrigger — selekcja armaty: siła ścieżki grafu (danaco_graf/graf.py) ──
# Wcześniej: siła = ŚREDNIA pewność węzłów ścieżki. Średnia premiowała wariant
# ostrożny (A) i karała ofensywny (C) — system z definicji wybierał przeciętność.
# Teraz siła łączy DWA sygnały (zmiana charakteru selekcji, nie progu objętości):
#   siła = waga_min · min_ogniwa  +  waga_ev · wartość_oczekiwana
#   • min_ogniwa  = MINIMUM pewności na ścieżce (najsłabsze ogniwo) — podłoga
#     odporności: łańcuch z jednym fatalnym ogniwem nie wygrywa „średnią".
#   • wartość_oczekiwana = pułap × prawdopodobieństwo, gdzie
#       pułap            = MAX pewności na ścieżce (najmocniejsze ogniwo / oręż),
#       prawdopodobieństwo = ŚREDNIA GEOMETRYCZNA pewności (nie karze długości
#       łańcucha tak jak iloczyn). Dzięki temu ryzykowna, ale wysoko punktująca
#       linia (wysoki pułap) może przejść selekcję mimo niższego minimum.
# Wagi sumują się do 1.0; wartość oczekiwana waży więcej niż podłoga, by upside
# realnie ważył. Zmiana wag = zmiana w tym jednym miejscu.
ARMATA_SELEKCJA = {
    'waga_min_ogniwa': 0.4,            # udział najsłabszego ogniwa (odporność)
    'waga_wartosc_oczekiwana': 0.6,    # udział wartości oczekiwanej (upside)
}


# ── DanacoGate — progi merytoryczne bramek audytu (danaco_audit/gate.py) ────
# Faza 2 (centralizacja progów): literały zaszyte w gate5/gate6/gate7/gate8
# przeniesione tutaj, by nie dryfowały względem dokumentacji bramek.
GATE5_MIN_ZNAKOW_UZASADNIENIA_WPLYWU = 100   # zarzut: uzasadnienie wpływu < N znaków = brak
GATE6_LIMIT_LISTOWANYCH_NARUSZEN_STYLU = 20  # ile naruszeń lintera trafia do uwag raportu
GATE7_PROG_PEWNOSCI_OGNIWA = 0.3             # najsłabsze ogniwo grafu poniżej progu = uwaga
GATE8_PROG_PODOBIENSTWA_CYTATU = 0.3         # podobieństwo teza↔orzeczenie poniżej = „naciągany"


# ── DanacoKoszty — stawki i widełki opłat sądowych (danaco_koszty/koszty.py) ──
# Faza 2 (centralizacja progów): wartości merytoryczne z kalkulatora kosztów.
# Podstawa prawna: Ustawa o kosztach sądowych w sprawach cywilnych (KSC).
OPLATA_STOSUNKOWA_ULAMEK = 0.05        # 5% wartości przedmiotu sporu (art. 13 KSC; apelacja/kasacja art. 18 KSC)
OPLATA_ZAZALENIE_ULAMEK = 0.01         # 1% wartości = 1/5 wpisu od pozwu (art. 19 ust. 3 KSC)
OPLATA_STOSUNKOWA_MIN_PLN = 30         # minimum opłaty stosunkowej (art. 13 KSC)
OPLATA_STOSUNKOWA_MAX_PLN = 200_000    # maksimum opłaty stosunkowej (art. 13 KSC)
OPLATA_ZAZALENIE_MAX_PLN = 40_000      # maksimum opłaty od zażalenia cywilnego (art. 19 ust. 3 KSC)
# Heurystyka zwolnienia od kosztów (art. 102 ust. 1 KSC / art. 246 PPSA):
ZWOLNIENIE_PROG_PROCENT_DOCHODU = 50   # koszty sprawy > N% dochodu miesięcznego = przesłanka
MINIMUM_SOCJALNE_PLN_OSOBA = 1500      # próg minimum socjalnego/osobę (heurystyka IPiSS — weryfikować aktualność)


# ── DanacoEgzekucja — opłaty komornicze (danaco_egzekucja/egzekucja.py) ──
# Podstawa: Ustawa z 28.02.2018 o kosztach komorniczych (u.k.k.).
KOMORNIK_OPLATA_ULAMEK = 0.10          # opłata stosunkowa od egzekucji świadczeń pieniężnych (art. 27 ust. 1 u.k.k.)
KOMORNIK_OPLATA_MIN_PLN = 200          # minimum opłaty (art. 27 ust. 1 u.k.k.)
KOMORNIK_OPLATA_MAX_PLN = 50_000       # maksimum opłaty (art. 27 ust. 1 u.k.k.)


# ── DanacoTerminy — progi operacyjne kalkulatora terminów (danaco_audit/terminy.py) ──
# Same długości terminów ustawowych pozostają w TERMINY_USTAWOWE (tabela per
# profil+reżim z podstawą prawną) — tu wyłącznie luźny próg operacyjny.
TERMINY_PROG_OSTRZEZENIA_DNI = 3  # pozostało ≤ N dni → ostrzeżenie o bliskim upływie terminu


# ── Lint pisma (bramka_jakosci + walidator_pisma) — wspólne progi redakcyjne ──
# code-review #10: literały (party_refs<3, cond>=4, bullets>3, <15 linii) były
# zaszyte ad hoc w dwóch miejscach — tu jest ich jedno źródło, by nie dryfowały.
PISMO_LINT = {
    'min_odwolan_do_rol_stron': 3,   # party_refs < N → uzasadnienie zbyt abstrakcyjne
    'max_zdan_warunkowych': 3,       # cond > N → błąd warunkowości (czyli cond >= N+1)
    'max_linii_wypunktowanych': 3,   # bullets > N → zakaz wypunktowania w uzasadnieniu
    'min_linii_pisma': 15,           # poniżej → pismo zbyt krótkie
}


# ── Pętla iteracyjna STRATEG↔SĘDZIA (orchestrator) ─────────────────────────
# Kanon (ARCHITEKTURA_AGENTOWA §3.6 / METODYKA §9.1): przy werdykcie UPADA /
# DO PRZEBUDOWY tok ZAWRACA do Stratega (DanacoTrigger) i odbudowuje oś. To jest
# pętla iteracyjna budowy linii — najgłębszy mechanizm jakości osi wiodącej.
# Licznik prób chroni przed nieskończoną pętlą: po wyczerpaniu limitu tok staje
# twardo i czeka na operatora (świadomą decyzję), zamiast przelatywać dalej.
ITERACJA_STRATEG_SEDZIA = {
    'max_prob_przebudowy_osi': 3,   # ile razy auto-zawracamy do Stratega po UPADA/DO PRZEBUDOWY
}


# ── DanacoRejestr — dziennik sprawy (.danaco-log) ───────────────────────────
# Faza 3: rotacja dziennika zgodna z doktryną nieusuwalności — po przekroczeniu
# progu bieżący plik jest przemianowywany na `.danaco-log.archiwum-NNN` (nic nie
# jest usuwane), a nowy plik otwiera wpis archiwizacyjny z sumą SHA-256 archiwum
# (danaco_rejestr/rejestr.py: _archiwizuj_log_jesli_trzeba).
DZIENNIK_PROG_ARCHIWIZACJI_BAJTOW = 50 * 1024 * 1024  # 50 MB
