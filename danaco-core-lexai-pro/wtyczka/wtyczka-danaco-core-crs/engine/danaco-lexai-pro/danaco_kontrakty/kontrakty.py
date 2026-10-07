#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# GENEROWANE przez skrypty/generuj_warstwy.py z danaco-kontrakty/*.yaml — nie edytuj ręcznie (źródło prawdy: YAML + danaco_wspolne/progi.py).
"""
DanacoKontrakty — jedno źródło prawdy warunków pracy (Danaco Core CRS Pro)
=========================================================================

Każdy etap/moduł ma KONTRAKT: wymagane sekcje w .danaco-index, progi liczbowe
(także per rygor), reguły jakościowe i format artefaktu wynikowego. Ten sam
kontrakt napędza trzy rzeczy:
  1) WALIDATORY (kod wymuszający — danaco_audit/walidatory_etapow.py),
  2) INSTRUKCJE skilli (SKILL.md/INSTRUKCJA generowane z kontraktów),
  3) TESTY (każdy próg/reguła ma test).

Plik jest GENEROWANY z danaco-kontrakty/<komponent>.yaml (skrypty/generuj_warstwy.py).
Zmiana progu = zmiana w jednym miejscu (danaco_wspolne/progi.py albo YAML).
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from danaco_wspolne import progi  # noqa: E402

RYGORY = ('liberalny', 'rygor', 'sciezka_sn')
REZIMY = ('karny', 'cywilny', 'administracyjny', 'podatkowy', 'pracowniczy', 'ubezpieczeniowy')

# Profile pism per kategoria (zaskarżeniowe wymagają Gate 5)
PROFILE_ZASKARZENIOWE = ('apelacja', 'zazalenie', 'kasacja', 'skarga_kasacyjna', 'skarga_wsa', 'sprzeciw', 'skarga')
PROFILE_PIERWSZOINSTANCYJNE = ('pozew', 'odpowiedz_na_pozew', 'wniosek', 'akt_oskarzenia', 'odwolanie')

# ── Kontrakty etapów (źródło: danaco-kontrakty/*.yaml + danaco_wspolne/progi.py) ──
KONTRAKTY: dict[str, dict] = {
    "DanacoWszczecie": {
        'rola': 'Wszczęcie i ramowanie sprawy',
        'wymagane_sekcje': ['metryka'],
        'wymagane_pola_metryki': ['rezim', 'rola'],
        'progi': {},
        'bramki': [0, 1],
        'artefakt': 'Case Header',
        'reguly': [
            'Ustal reżim procesowy i rolę procesową operatora (aktywna/pasywna wg reżimu).',
            'Oblicz terminy i przedawnienie względem daty bieżącej — nie deklaratywnie.',
            'Ustal właściwość rzeczową, miejscową i funkcjonalną oraz forum.',
            'Wartość przedmiotu sporu (WPS) i opłatę wstępną — gdy dotyczy.',
        ],
        'zakazy': ['Nie zakładaj reżimu domyślnego — wymuś ustalenie z operatorem.'],
    },
    "DanacoDiagnostic": {
        'rola': 'Diagnostyka akt i rekonstrukcja stanu faktycznego',
        'wymagane_sekcje': ['fakty', 'dowody'],
        'progi': {
            'min_faktow': progi.KONSTRUKCJA["min_faktow_zidentyfikowanych"],
            'min_dowodow': progi.KONSTRUKCJA["min_dowodow_powiazanych"],
            'min_korelacji_krossdok': progi.KONSTRUKCJA["min_korelacji_krossdok"],
            'min_znalezisk_dekonstrukcji': progi.DEKONSTRUKCJA["min_znalezisk_lacznie"],
            'min_znalezisk_per_wymiar': progi.DEKONSTRUKCJA["min_znalezisk_per_wymiar"],
            'liczba_wymiarow_dekonstrukcji': progi.DEKONSTRUKCJA["liczba_wymiarow"],
        },
        'bramki': [2, 7],
        'artefakt': 'Mapa sprawy + Karta kontrolna + Raport dekonstrukcyjny',
        'reguly': [
            'Każdy fakt z pinpointem dowodowym (D-XX / karta akt).',
            'Entity tracking: osoby, podmioty, kwoty, daty; timeline as proof.',
            'Dekonstrukcja narracji przeciwnika w 6 wymiarach: sprzeczności inter dicta, różnice wersji, przemilczenia, wytrychy proceduralne, błędy sądu, nieadekwatność dowodu.',
            'Każdy fakt → węzeł grafu; relacja dowód→fakt (udowadnia).',
        ],
        'zakazy': ['Brak faktu bez dowodu = FAKT_NIEUDOWODNIONY (blokada Gate 2).'],
    },
    "DanacoLex": {
        'rola': 'Praca z prawem — nawigacja LEX i prowenancja',
        'wymagane_sekcje': ['lex', 'cytaty'],
        'progi_per_rygor': progi.LEX_PER_RYGOR,
        'bramki': [3, 8],
        'artefakt': 'Dokument operacyjny LEX',
        'reguly': [
            'Każdy cytat (artykuł, sygnatura, doktryna) poprzedzony realnym wywołaniem lex_*.',
            'Pakiet wiedzy o przepisie: lex_pakiet → przepis + orzecznictwo + komentarze + linie.',
            'Linie orzecznicze i rozbieżności judykatury — ustal i odnotuj.',
            'Brak komentarza w bazie → odnotuj wprost, nie uzupełniaj z pamięci.',
        ],
        'zakazy': [
            'Cytat bez wpisu w LEX_TRACE = blokada Gate 3 (BLOK w rygor/sciezka_sn).',
            'Sygnatura bez wcześniejszego wywołania nawigatora.',
            'Teza orzeczenia niezgodna z tezą pisma (wierność < próg) = Gate 8.',
        ],
    },
    "DanacoSentinel": {
        'rola': 'Sonda dostępności prawa z bazy LEX (krok niezależny)',
        'wymagane_sekcje': ['lex'],
        'progi': {},
        'bramki': [3],
        'artefakt': 'Raport Sentinel (KONTYNUUJ / DEGRADED / STOP)',
        'reguly': [
            'Krok NIEZALEŻNY — sonda realnej dostępności prawa z bazy LEX PRZED pracą prawną.',
            'Kontrola śladu LEX_TRACE: baza odpowiada (ślad obecny) czy cicho pusta (brak śladu).',
            'Rekomendacja KONTYNUUJ / DEGRADED / STOP zasila bramkę 3 (prowenancja).',
        ],
        'zakazy': [
            'Wejście w subsumpcję/redakcję przy rekomendacji STOP (cytaty bez śladu LEX_TRACE).',
        ],
    },
    "DanacoSubsumpcja": {
        'rola': 'Subsumpcja klasyczna — kotwica 5-elementowa i PVP',
        'wymagane_sekcje': ['subsumpcje'],
        'progi': {
            'min_elementow_kotwicy': progi.SUBSUMPCJA_KLASYCZNA["min_elementow_kotwicy"],
            'min_wariantow_pvp': progi.SUBSUMPCJA_KLASYCZNA["min_wariantow_pvp"],
            'min_kandydatow_armaty': progi.SUBSUMPCJA_KLASYCZNA["min_kandydatow_armaty"],
            'min_norm_oczywistych_per_teza': progi.RATIO_DIAGNOSTYKA["min_norm_oczywistych_per_teza"],
            'min_norm_nieoczywistych_per_teza': progi.RATIO_DIAGNOSTYKA["min_norm_nieoczywistych_per_teza"],
            'min_kontrargumentow_per_teza': progi.RATIO_DIAGNOSTYKA["min_kontrargumentow_per_teza"],
            'max_kandydatow_armaty_glownej': progi.RATIO_DIAGNOSTYKA["max_kandydatow_armaty_glownej"],
        },
        'bramki': [2, 7, 8],
        'artefakt': 'Raport subsumpcyjny klasyczny (PVP A/B/C)',
        'reguly': [
            'Kotwica 5-elementowa: norma + próg uznania + fakt + dowód + skutek.',
            'Warianty PVP: A (ostrożny), B (zbalansowany), C (agresywny) — min. 3 (PODŁOGA).',
            'Min. 5 norm bazowych i 3 normy dodatkowe per teza.',
            'Kandydaci armaty: liczba ścieżek to podłoga; BRAMKĄ jest selekcja — z dostępnych ścieżek grafu wskaż ≥2 realnie decydujące o wyniku (z uzasadnieniem każdej) i uzasadnij, czemu reszta to rezerwa (kandydaci_armaty.decydujace + rezerwa_uzasadnienie).',
        ],
        'zakazy': ['Teza bez kotwicy 5-elementowej = niekompletna subsumpcja.'],
    },
    "DanacoFlow": {
        'rola': 'Argumentacja nieoczywista',
        'wymagane_sekcje': ['kreatywna'],
        'progi_per_rygor': {
            'liberalny': {
                'min_propozycji_lacznie': progi.SUBSUMPCJA_KREATYWNA["min_propozycji_lacznie"],
            },
            'rygor': {
                'min_propozycji_lacznie': progi.SUBSUMPCJA_KREATYWNA["min_propozycji_lacznie"],
            },
            'sciezka_sn': {
                'min_propozycji_lacznie': progi.SUBSUMPCJA_KREATYWNA["min_propozycji_sciezka_sn"],
            },
        },
        'progi': {
            'min_propozycji_per_wymiar': progi.SUBSUMPCJA_KREATYWNA["min_propozycji_per_wymiar"],
            'liczba_wymiarow': progi.SUBSUMPCJA_KREATYWNA["liczba_wymiarow"],
        },
        'bramki': [7, 8],
        'artefakt': 'Raport subsumpcyjny kreatywny',
        'reguly': [
            '6 wymiarów: lex specialis ukryta, klauzule generalne in concreto, synteza międzygałęziowa, wykładnia konstytucyjna, wykładnia konwencyjna, argument z zasad.',
            'Min. 2 propozycje per wymiar; min. 12 łącznie (20 dla sciezka_sn) — to PODŁOGA przeciw lenistwu.',
            'BRAMKA PRZEJŚCIA to selekcja, nie wolumen — wskaż ≥2 propozycje realnie zmieniające wynik (z uzasadnieniem każdej) i uzasadnij, czemu reszta to rezerwa (sekcja.decydujace + rezerwa_uzasadnienie).',
            'Każda propozycja zakotwiczona w LEX — bez cytatów z pamięci.',
        ],
        'zakazy': ['Kontrola zgodności z aktami nadrzędnymi (konstytucja/konwencja).'],
    },
    "DanacoContra": {
        'rola': 'Kontrargumentacja — czerwony zespół',
        'wymagane_sekcje': ['contra'],
        'progi': {
            'min_kontrargumentow': progi.CONTRA["min_kontrargumentow"],
            'min_pozycji_macierzy_ryzyka': progi.CONTRA["min_pozycji_macierzy_ryzyka"],
            'min_kontrargumentow_per_teza': progi.RATIO_DIAGNOSTYKA["min_kontrargumentow_per_teza"],
        },
        'bramki': [7],
        'artefakt': 'Macierz kontrargumentów',
        'reguly': [
            '6 wymiarów ataku; min. 3 kontrargumenty per teza.',
            'Dla każdego kontrargumentu: nasza riposta + ocena ryzyka.',
            "Cień przeciwnika re-atakuje każdą nową tezę → krawędzie 'podważa' w grafie.",
        ],
        'zakazy': ['Teza bez macierzy ryzyka = niekompletna obrona.'],
    },
    "DanacoTrigger": {
        'rola': 'Synteza strategiczna i selekcja armaty',
        'wymagane_sekcje': ['armata'],
        'progi': {
            'min_kandydatow_armaty_glownej': progi.RATIO_DIAGNOSTYKA["min_kandydatow_armaty_glownej"],
            'max_kandydatow_armaty_glownej': progi.RATIO_DIAGNOSTYKA["max_kandydatow_armaty_glownej"],
        },
        'bramki': [7, 9],
        'artefakt': 'Synteza strategiczna',
        'reguly': [
            'Konwergencja wyników wszystkich etapów analitycznych.',
            'Selekcja armaty głównej (1–2) jako najsilniejsza ścieżka grafu.',
            'Scoring szans + plan długoterminowy (lista pism w cyklu sprawy).',
        ],
        'zakazy': ['Więcej niż 2 armaty główne = rozmycie strategii.'],
    },
    "DanacoSedzia": {
        'rola': 'Próbny sąd — obalenie wiodącej linii',
        'wymagane_sekcje': ['werdykt_sedziego'],
        'progi': {},
        'bramki': [7, 9],
        'artefakt': 'Werdykt próbnego sądu',
        'reguly': [
            'Po wyborze wiodącej linii atakujesz JĄ, nie liczysz argumentów — jedno zadanie to obalić ją najlepszym kontrargumentem i orzecznictwem obalającym.',
            'Werdykt jest jakościowy (BRONI SIĘ / UPADA / DO PRZEBUDOWY) — rozstrzyga celność ciosu, nie objętość; albo cios przewraca tezę, albo nie.',
            'Cios mierzony w punkt nośny linii (najsłabsze ogniwo grafu, przecięcia przeciwnika), nie generyczna lista zagrożeń.',
            'Każda podstawa obalenia zakotwiczona w LEX (prowenancja) — bez cytatów z pamięci; orzeczenie obalające z pomiarem wierności.',
            'Werdykt jest punktem kontrolnym operatora — maszyna staje i czeka na reakcję prowadzącego (przyjęcie, przebudowa linii albo świadome dalej).',
        ],
        'zakazy': [
            'Werdykt „zaliczony" objętością — lista N kontrargumentów zamiast jednego rozstrzygającego ciosu.',
            'Obalenie bez normy albo orzeczenia z prowenancją (cytat z pamięci).',
            'Przejście do redakcji bez reakcji operatora na werdykt (twardy checkpoint).',
        ],
    },
    "DanacoStudio": {
        'rola': 'Generowanie artefaktów i pisma',
        'wymagane_sekcje': [],
        'progi': {
            'liczba_elementow_briefu': progi.KONSPEKT["liczba_elementow_konstytutywnych"],
            'min_linii_pisma': progi.PISMO_LINT["min_linii_pisma"],
            'min_odwolan_do_rol_stron': progi.PISMO_LINT["min_odwolan_do_rol_stron"],
            'max_zdan_warunkowych': progi.PISMO_LINT["max_zdan_warunkowych"],
            'max_linii_wypunktowanych': progi.PISMO_LINT["max_linii_wypunktowanych"],
        },
        'bramki': [4, 6, 8],
        'artefakt': 'Pakiet brandowany + Brief (11 elementów) + Pismo A–I',
        'reguly': [
            'Brief pisma w 11 elementach konstytutywnych — PUNKT KONTROLNY operatora.',
            'Pismo realizuje wszystkie elementy zatwierdzonego briefu (Gate 4).',
            'Min. 3 odwołania do ról stron; styl ekspercki; zakaz hedgingu.',
            'Pismo procesowe w kanonicznym wzorcu A–I (DOCX, edytowalne).',
        ],
        'zakazy': ['Pełne pismo przed akceptacją briefu przez operatora.'],
    },
    "DanacoGate": {
        'rola': 'Audyt jakości',
        'wymagane_sekcje': [],
        'progi': {
            'liczba_bramek': 10,
            'wymagane_pass': progi.AUDYT["wymagane_pass_dla_dopuszczenia"],
        },
        'bramki': [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        'artefakt': 'Raport audytu',
        'reguly': ['Werdykt DOPUSZCZONE wymaga braku FAIL z blokadą KRYTYCZNA/BLOK.'],
        'zakazy': ['Dopuszczenie pisma z otwartą blokadą krytyczną.'],
    },
    "DanacoReach": {
        'rola': 'Etap wykonawczy i egzekucyjny',
        'wymagane_sekcje': [],
        'progi': {},
        'bramki': [0, 1],
        'artefakt': 'Pisma egzekucyjne + Analiza prawna',
        'reguly': [
            'Sposób egzekucji + kalkulacja opłat komorniczych.',
            'Skarga na czynności komornika — art. 767 KPC; termin 7 dni.',
        ],
        'zakazy': [],
    },
}

# Moduł-skille (artefakt = Analiza prawna; DanacoStyl ma artefakt własny — raport lintu)
MODUL_SKILLE = {
    "DanacoForum": {
        'bramki': [0],
        'zakres': 'właściwość i forum',
    },
    "DanacoTerminy": {
        'bramki': [1],
        'zakres': 'terminy/przedawnienie',
    },
    "DanacoOrzecznictwo": {
        'bramki': [3, 8],
        'zakres': 'linie orzecznicze',
    },
    "DanacoProof": {
        'bramki': [2],
        'zakres': 'ciężar i luki dowodowe',
    },
    "DanacoZgodnosc": {
        'bramki': [7],
        'zakres': 'kontrola konst.-konwencyjna',
    },
    "DanacoPrognoza": {
        'bramki': [9],
        'zakres': 'scoring/BATNA',
    },
    "DanacoZabezpieczenie": {
        'bramki': [1, 2],
        'zakres': 'zabezpieczenie roszczenia',
    },
    "DanacoZarzuty": {
        'bramki': [5],
        'zakres': 'zarzuty zaskarżeniowe',
    },
    "DanacoKoszty": {
        'bramki': [1],
        'zakres': 'kosztorys/WPS',
    },
    "DanacoEgzekucja": {
        'bramki': [0, 1],
        'zakres': 'egzekucja',
    },
    "DanacoUgoda": {
        'bramki': [],
        'zakres': 'widełki ugodowe / spór vs ugoda',
    },
    "DanacoDoreczenia": {
        'bramki': [1],
        'zakres': 'doręczenia i e-składanie',
    },
    "DanacoStyl": {
        'bramki': [6],
        'zakres': 'linter językowy / styl ekspercki',
        'artefakt': 'Raport lintu językowego (Gate 6)',
    },
    "DanacoKorelacje": {
        'bramki': [7],
        'zakres': 'powiązania, res iudicata, litispendencja i kontekst portfela spraw',
    },
    "DanacoCompas": {
        'bramki': [2],
        'zakres': 'wczytanie techniczne (OCR) i pomiar pokrycia akt',
    },
    "DanacoStreszczenia": {
        'bramki': [2],
        'zakres': 'streszczenia dla każdego dokumentu akt sprawy',
    },
}


# ── Klastry operacyjne — wykonywalne spięcie komponentów w ETAPY ANALIZY ──
# Kanon struktury z SKILL.md §5 / ARCHITEKTURA_AGENTOWA.md §6, przeniesiony do danych:
# klaster = uruchamialna jednostka pracy (sekwencja komponentów delegowanych agentom
# przez orkiestratora z oceną jakości po każdym kroku — funkcja `petla_klastra()`,
# narzędzie `orchestrator_deleguj` z `parametry.klaster`). Komponenty etapowe
# podlegają walidacji progowej (KONTRAKTY); usługi/moduły bez kontraktu są
# delegowane ze śladem w logu (BEZ_PROGOW). System RÓWNOLEGŁY do MODULY_ZBIORCZE
# niżej (10 klastrów tu vs 7 modułów tam — inny podział tych samych komponentów;
# oba żywe, porównywane testem parytetu `test_parytet_etapy.py`, faza F3) — nie
# ten sam byt. Klaster NIE ma własnego slug-a skilla (pole `skill_etapu` usunięte
# 2026-07-01 — wskazywało na skille `etap-*` skasowane w P-1, nieczytane przez
# żaden kod).
KLASTRY_OPERACYJNE = {
    "DanacoControl": {
        'opis': 'sterowanie i orkiestracja',
        'komponenty': ['DanacoOrchestrator', 'DanacoRejestr', 'DanacoTools', 'DanacoMost'],
    },
    "DanacoIntake": {
        'opis': 'wejście i ramowanie sprawy (pre-0, 0, 1)',
        'komponenty': ['DanacoEntry', 'DanacoWszczecie', 'DanacoUpdate', 'DanacoEvent'],
    },
    "DanacoDiagnostic": {
        'opis': 'diagnostyka akt i dowodu (2, 7)',
        'komponenty': ['DanacoDiagnostic', 'DanacoProof'],
    },
    "DanacoLex": {
        'opis': 'prawo i orzecznictwo (3, 8)',
        'komponenty': ['DanacoLex', 'DanacoSentinel', 'DanacoOrzecznictwo', 'DanacoZgodnosc'],
    },
    "DanacoSubsumpcja": {
        'opis': 'subsumpcja i argumentacja (zasila 7)',
        'komponenty': ['DanacoSubsumpcja', 'DanacoFlow'],
    },
    "DanacoContra": {
        'opis': 'kontrargumentacja i analiza przeciwnika (7)',
        'komponenty': ['DanacoContra', 'DanacoArmata'],
    },
    "DanacoStrategia": {
        'opis': 'strategia, próbny sąd wiodącej linii, prognoza, koszty, ugoda',
        'komponenty': [
            'DanacoTrigger',
            'DanacoSedzia',
            'DanacoPrognoza',
            'DanacoKoszty',
            'DanacoUgoda',
        ],
    },
    "DanacoStudio": {
        'opis': 'redakcja i kontrola pisma (4, 5, 6)',
        'komponenty': ['DanacoStudio', 'DanacoStyl', 'DanacoZarzuty', 'DanacoZabezpieczenie'],
    },
    "DanacoGate": {
        'opis': 'audyt jakości i werdykt (0–9)',
        'komponenty': ['DanacoGate'],
    },
    "DanacoEgzekucja": {
        'opis': 'etap wykonawczy i egzekucyjny',
        'komponenty': ['DanacoReach', 'DanacoEgzekucja', 'DanacoDoreczenia'],
    },
}


# ── Moduły zbiorcze Case–Delta — „widoczne drzwi" (MASTER §2.2, §5, §4.3 P-1/P-2) ──
# 7 grubych wejść scenariuszowych. Za każdymi drzwiami orchestrator deleguje WPROST
# do komponentów `danaco-*` (Wzorzec 1, statyczny PLAN; bez warstwy pośredniej, bez
# rejestracji serwera — D-1). Pochłaniają 10 skilli `etap-*` (kasowane jako osobne
# pozycje; etap-audyt→bramki/Gate, etap-sterowanie→orchestrator NIE są drzwiami).
# `komponenty` = slugi `danaco-*` w kolejności delegacji (kontrakt C-1, pole
# `komponenty`); `sekcje_vault` = sekcje vault zasilane przez moduł.
# Slug SKILLA modułu = klucz mapy (skills/<slug>/ — generowany przez
# skrypty/generuj_etapy.py): jedne drzwi zamiast 33 komponentów.
MODULY_ZBIORCZE = {
    "case": {
        'nazwa': 'Danaco Case',
        'tytul': 'Wszczęcie i ramowanie sprawy',
        'opis': 'przyjęcie i ramowanie — reżim, rola, forum, terminy materialne, koszty, powiązania portfela',
        'wchlania': ['etap-wejscie'],
        'komponenty': [
            'danaco-wszczecie',
            'danaco-forum',
            'danaco-terminy',
            'danaco-koszty',
            'danaco-korelacje',
        ],
        'sekcje_vault': ['koszty'],
    },
    "akta": {
        'nazwa': 'Danaco Akta',
        'tytul': 'Analiza akt i dowodu',
        'opis': 'diagnostyka akt, mapa dowodów, ciężar i luki dowodowe',
        'wchlania': ['etap-diagnostyka'],
        'komponenty': [
            'danaco-tools',
            'danaco-compas',
            'danaco-diagnostic',
            'danaco-proof',
            'danaco-streszczenia',
        ],
        'sekcje_vault': ['dowody'],
    },
    "ratio": {
        'nazwa': 'Danaco Ratio',
        'tytul': 'Prawo i subsumpcja',
        'opis': 'podstawy prawne z prowenancją, orzecznictwo, kontrola konstytucyjno-konwencyjna oraz subsumpcja i argumentacja',
        'wchlania': ['etap-prawo', 'etap-subsumpcja'],
        'komponenty': [
            'danaco-sentinel',
            'danaco-lex',
            'danaco-orzecznictwo',
            'danaco-zgodnosc',
            'danaco-subsumpcja',
            'danaco-flow',
        ],
        'sekcje_vault': ['lex', 'subsumpcje'],
    },
    "strategia": {
        'nazwa': 'Danaco Strategia',
        'tytul': 'Strategia, kontra, prognoza i ugoda',
        'opis': 'kontrargumentacja i analiza przeciwnika, synteza wiodącej linii, prognoza/BATNA, kosztorys i widełki ugodowe',
        'wchlania': ['etap-kontra', 'etap-strategia'],
        'komponenty': [
            'danaco-contra',
            'danaco-armata',
            'danaco-trigger',
            'danaco-prognoza',
            'danaco-ugoda',
        ],
        'sekcje_vault': ['ryzyko', 'briefing', 'prognoza_scenariusze', 'ugoda'],
    },
    "sad": {
        'nazwa': 'Danaco Sad',
        'tytul': 'Próbny sąd (red team linii wiodącej)',
        'opis': 'adwersaryjna weryfikacja osi pisma w pętli PETL×3 — werdykt BRONI SIĘ / UPADA / DO PRZEBUDOWY',
        'wchlania': [],
        'komponenty': ['danaco-sedzia'],
        'sekcje_vault': ['werdykt_sedziego'],
    },
    "redakcja": {
        'nazwa': 'Danaco Redakcja',
        'tytul': 'Redakcja i kontrola pisma',
        'opis': 'redakcja pisma we wzorcu sądowym, linter stylu, zarzuty zaskarżeniowe, zabezpieczenie roszczenia, doręczenia',
        'wchlania': ['etap-redakcja'],
        'komponenty': [
            'danaco-studio',
            'danaco-styl',
            'danaco-zarzuty',
            'danaco-zabezpieczenie',
            'danaco-doreczenia',
        ],
        'sekcje_vault': ['artefakty', 'gate_raport', 'briefing'],
    },
    "delta": {
        'nazwa': 'Danaco Delta',
        'tytul': 'Wznowienie i prowadzenie postępowania',
        'opis': 're-run sprawy w toku — nowe zdarzenia, kaskada terminów, egzekucja, doręczenia, chronologia',
        'wchlania': ['etap-egzekucja'],
        'komponenty': ['danaco-update', 'danaco-event', 'danaco-egzekucja', 'danaco-reach'],
        'sekcje_vault': ['chronologia', 'terminy'],
    },
}


def klaster(nazwa: str) -> dict:
    """Zwraca definicję klastra operacyjnego; KeyError gdy nieznany."""
    return KLASTRY_OPERACYJNE[nazwa]


def wszystkie_klastry() -> list[str]:
    return list(KLASTRY_OPERACYJNE)


def modul_zbiorczy(slug: str) -> dict:
    """Zwraca definicję modułu zbiorczego Case–Delta; KeyError gdy nieznany."""
    return MODULY_ZBIORCZE[slug]


def wszystkie_moduly_zbiorcze() -> list[str]:
    return list(MODULY_ZBIORCZE)


def kontrakt(etap: str) -> dict:
    """Zwraca kontrakt etapu; KeyError gdy nieznany."""
    return KONTRAKTY[etap]


def progi_lex(rygor: str) -> dict:
    """Progi wywołań nawigatora LEX per rygor."""
    if rygor not in progi.LEX_PER_RYGOR:
        raise ValueError(f"Nieznany rygor: {rygor}. Dozwolone: {RYGORY}")
    return progi.LEX_PER_RYGOR[rygor]


def min_propozycji_kreatywnych(rygor: str) -> int:
    """Min. propozycji argumentacji nieoczywistej per rygor."""
    k = KONTRAKTY["DanacoFlow"]["progi_per_rygor"]
    return k.get(rygor, k["rygor"])["min_propozycji_lacznie"]


def czy_zaskarzeniowy(profil: str) -> bool:
    return (profil or "").lower() in PROFILE_ZASKARZENIOWE


def wszystkie_etapy() -> list[str]:
    return list(KONTRAKTY)


if __name__ == "__main__":
    import json
    print("etapy:", wszystkie_etapy())
    print("LEX progi rygor:", progi_lex("rygor"))
    print("kreatywna sciezka_sn:", min_propozycji_kreatywnych("sciezka_sn"))
    print("DanacoDiagnostic progi:", json.dumps(KONTRAKTY["DanacoDiagnostic"]["progi"], ensure_ascii=False))
