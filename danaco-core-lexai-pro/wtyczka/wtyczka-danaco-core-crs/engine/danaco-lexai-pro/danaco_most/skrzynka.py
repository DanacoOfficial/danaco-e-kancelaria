#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoMost — skrzynka HUB↔Claude + odbicie .danaco-index → vault.json
=====================================================================

Lokalny obieg dwukierunkowy z aplikacją DanacoHUB. Klientem serwera MCP pluginu
jest Claude; HUB i plugin współdzielą pliki na dysku. Dwa kierunki:

  • operator → silnik: HUB zapisuje zlecenie do `_mcp_inbox/<job_id>.json`; Claude
    drenuje skrzynkę (`inbox_lista`), wykonuje narzędzia pluginu wg `preset`, po czym
    potwierdza (`inbox_potwierdz`) i odkłada wynik (`outbox_zapisz`).
  • silnik → operator: po wykonaniu narzędzi stan żyje w `.danaco-index`; `sync_vault`
    odbija go do rekordu `vault.cases[]` HUB-a (match po `folder`), żeby UI widziało
    etap, werdykty bram i artefakty.

Zasady:
  - Jedno źródło prawdy sprawy to `.danaco-index` (przez DanacoRejestr) — `sync_vault`
    czyta z niego, nie duplikuje modelu.
  - ROZDZIAŁ AUTORYTETU: `sync_vault` nadpisuje WYŁĄCZNIE pola sync-back (`POLA_SYNC`),
    nigdy danych wejściowych operatora (sygnatura, dokumenty, parametry briefu).
  - Zapisy atomowe (tmp → os.replace). Funkcje są defensywne (zły JSON → bezpieczny zwrot).

Niezawodność obiegu (faza 5):
  - blokada vaulta przez wspólną `danaco_wspolne/blokada.py` (5 prób, backoff
    0,5 s → 8 s z jitterem; `VAULT_ZABLOKOWANY` dopiero po wyczerpaniu prób),
  - lease zleceń (`podejmij_zlecenie`): podjęte zlecenie nosi {status: W_TOKU,
    lease_do, pid}; żywy lease blokuje podwójne podjęcie, wygasły jest przejmowany,
  - finalizacja w kolejności outbox → status inbox → sync vault (`zakoncz_zlecenie`),
  - pojednanie stanu (`pojednaj_stan`): nieudany sync to opóźnienie, nie utrata,
  - maszyna stanów briefu w sekcji `orkiestracja` indexu (ROBOCZY → DO_AKCEPTACJI →
    ZAAKCEPTOWANY → NIEAKTUALNY) — punkt kontrolny odporny na cofnięcia.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import secrets
import sys as _sys
import tempfile
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Optional

# DanacoRejestr — jedno źródło stanu sprawy. server.py dorzuca ścieżki, ale tu
# zabezpieczamy import także przy wywołaniu spoza serwera (testy, CLI).
_TU = Path(__file__).resolve().parent
_sys.path.insert(0, str(_TU.parent))
_sys.path.insert(0, str(_TU.parent / "danaco_rejestr"))

from danaco_wspolne.blokada import BlokadaPliku, lock_timeout_s  # noqa: E402

# ── słownik statusów i presetów ──
STATUS_NOWE = "NOWE"
STATUS_PRZETWARZANE = "PRZETWARZANE"
STATUS_W_TOKU = "W_TOKU"          # podjęte z lease (faza 5)
STATUS_GOTOWE = "GOTOWE"
STATUS_BLAD = "BLAD"
# Front A L4 (api_version:4, ADDYTYWNIE — P-5/M1/N8 pauza): nowe statusy obiegu.
# Stary klient nieznajacy ich mapuje CZEKA_NA_DANE -> PRZETWARZANE (R-1).
STATUS_CZEKA_NA_DANE = "CZEKA_NA_DANE"   # zlecenie wstrzymane — czeka na dane/decyzje operatora
STATUS_WZNOWIONE = "WZNOWIONE"           # zlecenie wznowione po wstrzymaniu/pauzie budzetu

# Jedno źródło prawdy presetów: każdy przycisk HUB (most-hub/presety_hub.json) MUSI
# mieć tu wykonywalną sekwencję (PRESET_SEKWENCJE niżej) — inaczej zlecenie z HUB
# leci NIEZNANY_PRESET. Presety sterujące (akcept_*, etap, metadane, aktualizacja,
# audyt, terminy, wokanda) są wewnętrzne (nie-przyciskowe).
# Aliasy slugów presetów (SLOWNIK_NAZW_FINAL §F): nowy slug kanoniczny ← stary slug
# akceptowany przy odczycie (osłona zgodności, plan §6; zmiana łamiąca pod api_version:4).
PRESET_ALIASY = {"mapa": "mapa_sprawy", "karta": "karta_sprawy"}
PRESETY = (
    # przyciski HUB (kanon SLOWNIK_NAZW_FINAL):
    "analiza_pelna", "mapa_sprawy", "karta_sprawy", "analiza", "dossier", "pismo", "ewidencja",
    "opis_pulpit", "streszczenia", "terminarz", "kalendarz", "doreczenie",
    # wewnętrzne / sterujące:
    "audyt", "terminy", "akcept_brief", "akcept_linia", "akcept_werdykt", "etap",
    "metadane", "aktualizacja", "wokanda",
) + tuple(PRESET_ALIASY)  # stare slugi (mapa, karta) nadal akceptowane

# Pola banera sprawy w vault, które wolno wypełnić narzędziem hub_metadane_zapisz
# (preset 'metadane' — ekstrakcja metadanych z akt NA ZLECENIE operatora; to jedyny
# wyjątek od rozdziału autorytetu, jawnie autoryzowany kliknięciem w UI).
# Mapa 1:1 z parserem HUB (__METADANE_KEY_MAP w DanacoHub.html).
METADANE_POLA = ("sygnatura", "klient", "rola", "strona_przeciw", "sad", "rodzaj",
                 "wps", "data_poczatkowa", "etap", "termin", "termin_label",
                 "opis_naglowka",
                 # Ustalane z akt (most-hub/presety_hub.json #7 — domknięcie luki §13):
                 # 'reprezentacja' = pełnomocnik strony naszej (HUB wyprowadza
                 #   ew.strona[].reprezentacja); 'prowadzacy' = skład orzekający / referent
                 #   (HUB wyprowadza ew.organy[].prowadzacy). Płaskie pola banera vault.
                 "reprezentacja", "reprezentacja_przeciw", "prowadzacy",
                 # Domknięcie banera (luka pól strukturalnych — 2026-06-17):
                 "przedmiot", "termin_posiedzenia", "termin_posiedzenia_label")

# Pola zagnieżdżonego słownika vault.cases[].sprawa_dane, które wolno wypełnić
# narzędziem hub_metadane_zapisz (preset 'ewidencja'/'metadane'/'analiza' — z akt,
# na zlecenie operatora). Zapis przez setdefault+update (nigdy replace) — NIE kasuje
# szkieletu (status_sprawy, data_wszczecia itd.). Tylko wartości NIEPUSTE.
SPRAWA_DANE_POLA = ("podstawa_prawna", "status_dowodow", "ocena_ryzyka",
                    "sedzia", "wydzial", "pelnomocnik_przeciw", "wps", "rezultat")

# Statusy dopuszczalne przy potwierdzaniu zlecenia (inbox) i w wyniku (outbox).
# Egzekwowane kodem: literówka NIE może trwale zdjąć zlecenia z obiegu ani zapisać
# do outboxa rekordu, którego HUB nie zrozumie.
STATUSY_POTWIERDZENIA = (STATUS_PRZETWARZANE, STATUS_GOTOWE, STATUS_BLAD,
                         STATUS_CZEKA_NA_DANE, STATUS_WZNOWIONE)
STATUSY_WYNIKU = ("OK", "BLAD", "CZEKA_NA_OPERATORA")

# Wykonywalne mapowanie preset → sekwencja narzędzi serwera (kanon obiegu; proza w
# SKRZYNKA.md ten słownik CYTUJE, nie odwrotnie). Każdy krok to narzędzie serwera
# wołane po (katalog_sprawy = case_dir, sygnatura) — w kolejności listy.
PRESET_SEKWENCJE = {
    "audyt": (
        {"narzedzie": "gate_audyt",
         "cel": "pełny audyt bramek sprawy (pre-0 na żądanie: ktore=['pre-0'])"},
    ),
    "terminy": (
        {"narzedzie": "terminy_skanuj",
         "cel": "skan węzłów czasu sprawy z alertami (progi 30/14/7/3/1 dni)"},
    ),
    # ZASADA OBIEGU (z palety inicjatorów HUB): krok terminów jest wbudowany w KAŻDY
    # pipeline analityczny/pisemny — wynik zasila terminarz HUB i magistralę terminów.
    "pismo": (
        {"narzedzie": "terminy_skanuj",
         "cel": "terminy/dopuszczalność na wejściu pisma (krok obowiązkowy każdego "
                "pipeline'u — zasila terminarz)"},
        {"narzedzie": "studio_draft",
         "cel": "projekt pisma we wzorcu A–I (brief → pismo); przy punkt_kontrolny=true "
                "STOP po briefie (CZEKA_NA_OPERATORA)"},
        {"narzedzie": "gate_audyt", "cel": "audyt pisma (fail-closed; DOPUSZCZONE = komplet 0–8)"},
    ),
    "analiza": (
        {"narzedzie": "orchestrator_petla",
         "cel": "pętla agentowa — delegacje etapów analizy wg stanu sprawy"},
        {"narzedzie": "terminy_skanuj",
         "cel": "przeliczenie terminów po analizie (krok obowiązkowy każdego pipeline'u)"},
        {"narzedzie": "studio_analiza_prawna", "cel": "artefakt analizy prawnej"},
    ),
    "akcept_brief": (
        {"narzedzie": "hub_brief_akceptuj",
         "cel": "utrwalenie akceptacji operatora w maszynie stanów briefu "
                "(DO_AKCEPTACJI → ZAAKCEPTOWANY; NIEAKTUALNY = odmowa — brief "
                "wymaga regeneracji presetem 'pismo')"},
        {"narzedzie": "studio_draft",
         "cel": "kontynuacja po akceptacji briefu przez operatora "
                "(zdejmuje stan OCZEKUJE_AKCEPTACJI_BRIEFU)"},
        {"narzedzie": "gate_audyt", "cel": "audyt pisma po punkcie kontrolnym"},
    ),
    # Twarde checkpointy operatora (próbny sąd): zatwierdzenie wiodącej linii i
    # reakcja na werdykt sędziego — wznawiają tok po decyzji podjętej z telefonu (HUB).
    # Krok 1 niesie decyzję z parametry zlecenia; krok 2 wznawia pętlę.
    "akcept_linia": (
        {"narzedzie": "orchestrator_checkpoint",
         "cel": "utrwalenie decyzji operatora na checkpoincie WIODACA_LINIA "
                "(parametry: punkt='WIODACA_LINIA', decyzja ∈ ZATWIERDZ/ZMIEN_LINIE/ODRZUC, "
                "uzasadnienie) — zdejmuje stan OCZEKUJE_DECYZJI"},
        {"narzedzie": "orchestrator_petla",
         "cel": "wznowienie pętli po decyzji (ZATWIERDZ → próbny sąd; ZMIEN_LINIE/ODRZUC "
                "zawracają do selekcji osi)"},
    ),
    "akcept_werdykt": (
        {"narzedzie": "orchestrator_checkpoint",
         "cel": "utrwalenie reakcji operatora na checkpoincie WERDYKT_SEDZIEGO "
                "(parametry: punkt='WERDYKT_SEDZIEGO', decyzja ∈ PRZYJMIJ/ARMATA_ZAPASOWA/"
                "PRZEBUDUJ/MIMO_TO_DALEJ, uzasadnienie) — zdejmuje stan OCZEKUJE_DECYZJI"},
        {"narzedzie": "orchestrator_petla",
         "cel": "wznowienie pętli po werdykcie (PRZYJMIJ/MIMO_TO_DALEJ → redakcja pisma; "
                "ARMATA_ZAPASOWA/PRZEBUDUJ → rekonstrukcja osi)"},
    ),
    "etap": (
        {"narzedzie": "orchestrator_etap",
         "cel": "uruchomienie JEDNEGO etapu analizy (klastra operacyjnego) jako jednostki "
                "— nazwa klastra w parametry.klaster (np. DanacoLex, DanacoDiagnostic); "
                "delegacja agentowa + ocena jakości po każdym komponencie"},
    ),
    "metadane": (
        {"narzedzie": "tools_pdf_tekst",
         "cel": "odczyt treści akt z case_dir (per dokument; skany: tools_ocr_pdf, "
                "obrazy: tools_ocr_obraz) — ustalenie metadanych sprawy WYŁĄCZNIE "
                "z treści dokumentów, nigdy z domysłu"},
        {"narzedzie": "hub_metadane_zapisz",
         "cel": "zapis ustalonych metadanych do banera sprawy w vault (tylko pola "
                "niepuste; pola nieustalone pomiń — nie nadpisuj)"},
    ),
    # Inicjator „Danaco Aktualizacja" (tryb DELTA): sprawa w toku nigdy nie jest
    # analizowana od zera — liczona jest wyłącznie delta nowego materiału (skill
    # /danaco-update, router wariant 1c).
    "aktualizacja": (
        {"narzedzie": "sprawa_projekcja",
         "cel": "projekcja bieżącego stanu sprawy (istniejące sekcje, eksporty, graf)"},
        {"narzedzie": "sprawa_diff",
         "cel": "DELTA: zdarzenia i nowy materiał od ostatniej projekcji — tylko to "
                "podlega analizie (sprawa w toku nie jest liczona od zera)"},
        {"narzedzie": "terminy_skanuj",
         "cel": "przeliczenie terminów po nowym materiale (krok obowiązkowy)"},
        {"narzedzie": "orchestrator_petla",
         "cel": "tok agentowy NA DELCIE: aktualizacja stanu, strategii i artefaktów "
                "+ nota zmian dla prowadzącego"},
    ),
    # Inicjator „Danaco Wokanda": memorandum na salę rozpraw.
    "wokanda": (
        {"narzedzie": "studio_memorandum_rozprawa",
         "cel": "memorandum „na salę”: mowa końcowa + plan przesłuchań + bank ripost "
                "+ mapa dowodów + przepisy pod rękę (lex_pakiet)"},
    ),
    # ── Przyciski HUB (most-hub/presety_hub.json) — sekwencje wykonywalne 1:1 ──
    "analiza_pelna": (
        {"narzedzie": "orchestrator_router", "cel": "rozpoznanie wejścia (1a/1b/1c)"},
        {"narzedzie": "orchestrator_petla",
         "cel": "pełna pętla agentowa akta→pismo; STOP na twardych checkpointach "
                "WIODACA_LINIA/WERDYKT_SEDZIEGO (CZEKA_NA_OPERATORA → presety "
                "akcept_linia/akcept_werdykt)"},
        {"narzedzie": "terminy_skanuj", "cel": "przeliczenie terminów (krok obowiązkowy)"},
        {"narzedzie": "studio_artefakt", "cel": "artefakt: mapa sprawy"},
        {"narzedzie": "studio_artefakt", "cel": "artefakt: karta kontrolna"},
        {"narzedzie": "studio_analiza_prawna", "cel": "artefakt analizy prawnej"},
        {"narzedzie": "prognoza_ilosciowa", "cel": "scoring/BATNA — prognoza ilościowa"},
        {"narzedzie": "gate_audyt", "cel": "pełny audyt bramek (fail-closed)"},
    ),
    "mapa_sprawy": (
        {"narzedzie": "sprawa_projekcja", "cel": "projekcja stanu sprawy"},
        {"narzedzie": "studio_artefakt", "cel": "artefakt: mapa sprawy"},
    ),
    "karta_sprawy": (
        {"narzedzie": "sprawa_projekcja", "cel": "projekcja stanu sprawy"},
        {"narzedzie": "studio_artefakt", "cel": "artefakt: karta kontrolna"},
    ),
    "dossier": (
        {"narzedzie": "sprawa_projekcja", "cel": "projekcja stanu sprawy"},
        {"narzedzie": "studio_memorandum_rozprawa", "cel": "memorandum na salę rozpraw"},
        {"narzedzie": "studio_artefakt", "cel": "artefakt: memorandum/dossier"},
    ),
    "ewidencja": (
        {"narzedzie": "tools_pdf_analiza", "cel": "analiza struktury akt (natywny/skan)"},
        {"narzedzie": "tools_pdf_tekst", "cel": "odczyt treści akt (skany: tools_ocr_pdf)"},
        {"narzedzie": "tools_ocr_pdf", "cel": "OCR skanów, gdy brak warstwy tekstowej"},
        {"narzedzie": "hub_metadane_zapisz", "cel": "zapis pól ewidencyjnych do banera vault"},
    ),
    "opis_pulpit": (
        {"narzedzie": "tools_pdf_tekst", "cel": "odczyt treści akt"},
        {"narzedzie": "sprawa_odczytaj_sekcje", "cel": "odczyt istniejących sekcji sprawy"},
        {"narzedzie": "sprawa_zapisz_sekcje",
         "cel": "zapis sekcji 'opis_pulpit' (pełny opis — sync-back do vault)"},
        {"narzedzie": "hub_metadane_zapisz", "cel": "krótki opis do banera (opis_naglowka)"},
    ),
    "streszczenia": (
        {"narzedzie": "tools_pdf_analiza", "cel": "analiza struktury dokumentów"},
        {"narzedzie": "tools_pdf_tekst", "cel": "odczyt treści (skany: tools_ocr_pdf)"},
        {"narzedzie": "tools_ocr_pdf", "cel": "OCR skanów, gdy potrzebny"},
        {"narzedzie": "tools_hash", "cel": "prowenancja źródeł (SHA-256)"},
        {"narzedzie": "sprawa_zapisz_sekcje",
         "cel": "zapis sekcji 'streszczenia' (sync-back do vault)"},
    ),
    "terminarz": (
        {"narzedzie": "tools_pdf_tekst", "cel": "odczyt dat/terminów z akt"},
        {"narzedzie": "terminy_zarejestruj", "cel": "rejestracja węzłów czasu sprawy"},
        {"narzedzie": "terminy_skanuj", "cel": "skan terminów z alertami (zasila terminarz HUB)"},
    ),
    "kalendarz": (
        {"narzedzie": "terminy_portfel", "cel": "portfelowy widok terminów (RO; render w HUB)"},
    ),
    "doreczenie": (
        {"narzedzie": "terminy_manager_rejestruj_doreczenie",
         "cel": "rejestracja doręczenia → biegnący termin (art. 165 § 1 KPC + dni wolne) "
                "+ kaskada czynności następczych (Danaco Calendar / N2)"},
    ),
}

# Aliasy (NAZ-2): stare slugi presetów wskazują tę samą sekwencję co kanoniczne —
# zlecenie ze starym 'mapa'/'karta' nie poleci NIEZNANY_PRESET ani KeyError.
for _stary, _nowy in PRESET_ALIASY.items():
    if _nowy in PRESET_SEKWENCJE:
        PRESET_SEKWENCJE.setdefault(_stary, PRESET_SEKWENCJE[_nowy])

# ── lokalizacja instalacji DanacoHUB (env → odkrywanie znanych lokalizacji) ──
# Nazwy zmiennych celowo TE SAME, których używa serwer_hub.py po stronie HUB
# (DANACO_MCP_INBOX / DANACO_MCP_OUTBOX / DANACO_VAULT / DANACO_SPRAWY_DIR) —
# jedna konwencja po obu stronach mostu. DANACO_HUB_DIR to korzeń instalacji,
# z którego wywodzą się pozostałe ścieżki.
_HUB_KANDYDACI = (
    Path("/srv/danaco/dane"),   # wspolny wolumen VPS (HUB hub.danaco-core.pl + serwer MCP mcp.danaco-core.pl)
)


def hub_katalog() -> Optional[Path]:
    """Korzeń instalacji DanacoHUB: env DANACO_HUB_DIR > pierwsza istniejąca znana lokalizacja."""
    env = os.environ.get("DANACO_HUB_DIR", "").strip()
    if env:
        return Path(env).expanduser()
    for kandydat in _HUB_KANDYDACI:
        if kandydat.is_dir():
            return kandydat
    return None


def hub_sciezki() -> dict:
    """Rozwiązane ścieżki obiegu: inbox/outbox/vault/sprawy_dir.

    Priorytet per składnik: env składnika > wyprowadzenie z DANACO_HUB_DIR/odkrytego
    korzenia. Zwraca {ok:False, powod:BRAK_KONFIGURACJI_HUB, ...} gdy nierozwiązywalne.
    """
    base = hub_katalog()

    def _p(env_name: str, *rel: str) -> Optional[Path]:
        v = os.environ.get(env_name, "").strip()
        if v:
            return Path(v).expanduser()
        return base.joinpath(*rel) if base is not None else None

    sciezki = {
        "inbox": _p("DANACO_MCP_INBOX", "_mcp_inbox"),
        "outbox": _p("DANACO_MCP_OUTBOX", "_mcp_outbox"),
        "vault": _p("DANACO_VAULT", "Danaco Core HUB", "vault.json"),
        "sprawy_dir": _p("DANACO_SPRAWY_DIR", "Katalog spraw procesowych"),
    }
    if any(v is None for v in sciezki.values()):
        return {"ok": False, "powod": "BRAK_KONFIGURACJI_HUB",
                "wskazowka": "ustaw zmienną środowiskową DANACO_HUB_DIR (katalog instalacji "
                             "DanacoHUB) albo komplet DANACO_MCP_INBOX / DANACO_MCP_OUTBOX / "
                             "DANACO_VAULT / DANACO_SPRAWY_DIR (np. w env serwera w .mcp.json)",
                "sprawdzone_lokalizacje": [str(k) for k in _HUB_KANDYDACI]}
    out = {k: str(v) for k, v in sciezki.items()}
    return {"ok": True, "hub": str(base) if base else "",
            "istnieje": {k: Path(v).exists() for k, v in out.items()}, **out}


def _rozwiaz(podana: "str | Path | None", klucz: str) -> Optional[Path]:
    """Ścieżka jawnie podana w wywołaniu > konfiguracja hub_sciezki(). None = nierozwiązana."""
    if podana:
        return Path(podana)
    s = hub_sciezki()
    return Path(s[klucz]) if s.get("ok") else None


def preset_plan(preset: str = "") -> dict:
    """Wykonywalny plan obiegu dla klienta MCP: sekwencje narzędzi per preset + procedura
    pętli + obsługa punktu kontrolnego. preset='' → wszystkie presety."""
    if preset and preset not in PRESETY:
        return {"ok": False, "powod": "NIEZNANY_PRESET", "preset": preset,
                "dozwolone": list(PRESETY)}
    wybrane = [preset] if preset else list(PRESETY)
    return {
        "ok": True,
        "presety": {p: [dict(krok) for krok in PRESET_SEKWENCJE[p]] for p in wybrane},
        # Kolejność finalizacji (faza 5, §8.2): wynik do outbox PRZED statusem inbox,
        # sync vault na końcu — awaria w dowolnym punkcie nie gubi wyniku.
        "petla": ["hub_pojednaj() — pojednanie stanu spraw z vault (start drenażu)",
                  "hub_inbox_lista() → zlecenia NOWE (+ przejęte po wygasłym lease)",
                  "hub_podejmij(job_id) — lease zlecenia (W_TOKU, lease_do, pid)",
                  "narzędzia wg presetu na (katalog_sprawy = sprawy_dir/case_folder, sygnatura)",
                  "hub_zakoncz(job_id, wynik, case_folder, sygnatura) — finalizacja w kolejności "
                  "outbox → status inbox → sync vault (albo te trzy kroki osobno, w TEJ kolejności: "
                  "hub_outbox_zapisz → hub_inbox_potwierdz('GOTOWE'|'BLAD') → hub_sync_vault)"],
        "punkt_kontrolny": "zlecenie z punkt_kontrolny=true (preset 'pismo'): STOP po briefie — "
                           "outbox status=CZEKA_NA_OPERATORA, hub_sync_vault wystawia "
                           "inbox=OCZEKUJE_AKCEPTACJI_BRIEFU; wznowienie = zlecenie 'akcept_brief'",
        "statusy_zlecenia": list((STATUS_NOWE,) + STATUSY_POTWIERDZENIA),
        "statusy_wyniku": list(STATUSY_WYNIKU),
    }

# ════════════════════════════════════════════════════════════════════════════
#  VAULT 2.2 — KANON SCHEMATU (MASTER §6.3 / Dok.2 §5)  [FUNDAMENT M1]
# ════════════════════════════════════════════════════════════════════════════
# JEDNO ŹRÓDŁO PRAWDY nazw 17 sekcji vault 2.2. Trzej producenci/konsumenci
# (reindex index_sprawy.py · sync-back sync_back.py/skrzynka.py · UI HUB) MUSZĄ
# czytać/pisać dokładnie te nazwy — koniec dryfu K10.
#
# Plik index_sprawy.py i sync_back.py żyją w drzewie HUB (osobny pakiet, brak
# importu danaco_most) — niosą WIERNĄ KOPIĘ tych stałych z komentarzem „MUSI być
# wyrównane do danaco_most.skrzynka". Ten plik jest kanonem; tamte kopiują.
VAULT_API_VERSION = "4"
VAULT_SCHEMA_WERSJA = "2.2"
# 17 sekcji 2.2 (MASTER §6.3). Kolejność = kolejność paneli pulpitu (Dok.2 §6.2/§7.1).
VAULT_2_2_SEKCJE = (
    "ewidencja", "terminy", "chronologia", "akta", "briefing", "lex",
    "watki", "czat_historia", "notatki_operatora", "koszty", "dowody",
    "ryzyko", "prognoza_scenariusze", "ugoda", "gate_raport", "artefakty",
)
# meta to 17. byt schematu (sekcja techniczna, nie „panel"). Pełny zbiór kluczy
# najwyższego poziomu rekordu sprawy 2.2 = sekcje + meta.
VAULT_2_2_KLUCZE = VAULT_2_2_SEKCJE + ("meta",)

# MAPA ZASILANIA: pole produkowane przez most/silnik (klucz POLA_SYNC / sekcja
# analityczna indexu) → sekcja 2.2, do której należy. Podłącza ISTNIEJĄCĄ,
# DZIAŁAJĄCĄ projekcję analityczną (dowody/ryzyka/armata_glowna/…) pod kontrakt
# 2.2 BEZ jej usuwania — pola strategiczne (kotwica_5el, atak_*) lądują w
# briefing/ryzyko zamiast żyć poza schematem (MASTER §6.3, Dok.2 §5 [REKOMENDACJA]).
# Pola spoza mapy (etap/bramy/inbox/sync_zrodlo/zaktualizowano…) to METADANE
# banera/obiegu — nie należą do żadnej z 17 sekcji merytorycznych.
POLA_SYNC_DO_SEKCJI_2_2 = {
    # ── zasilenie wprost ──
    "terminy": "terminy",
    "kalendarium": "chronologia",
    "opis_pulpit": "ewidencja",
    # W-degradacja-output-5: bogaty, USTRUKTURYZOWANY stan sprawy do pulpitu HUB
    # (poza redukcją do 2–4 zdań opis_pulpit). Należy do panelu ewidencji.
    "stan_sprawy": "ewidencja",
    "streszczenia": "akta",
    "dowody": "dowody",
    "ryzyka": "ryzyko",
    "scoring": "prognoza_scenariusze",
    "artefakty": "artefakty",
    "audyt_gate": "gate_raport",
    "bramy": "gate_raport",
    # ── pola strategiczne → briefing (oś główna/zapasowa, synteza, kotwica_5el) ──
    "armata_glowna": "briefing",
    "armata_zapasowa": "briefing",
    "synteza_strategiczna": "briefing",
    "subsumpcja_kotwice": "briefing",
    "kandydaci_armaty": "briefing",
    "warianty_pvp": "briefing",
    # ── kontrargumenty (atak_*) → ryzyko ──
    "kontrargumenty": "ryzyko",
    # ── LEX ──
    "linie_orzecznicze": "lex",
    "przepisy_bazowe": "lex",
    "orzecznictwo": "lex",
    # ── sprawy powiązane → wątki (widżet pulpitu HUB) ──
    "sprawy_powiazane": "watki",
}

# Pola, które WOLNO nadpisać sync-backiem (rozdział autorytetu).
# 'terminy' — łącznik Ł6: węzły czasu z magistrali (sekcja 'terminy' rejestru)
# zasilają terminarz HUB (vault.cases[].terminy).
# 'brief' — maszyna stanów briefu (faza 5, §8.4); 'sync_zrodlo' — odcisk stanu
# indexu z chwili syncu (faza 5, §8.3) — porównuje go pojednaj_stan.
# 'stan_sprawy' (W-degradacja-output-5) — USTRUKTURYZOWANY, bogaty stan pulpitu
# wyprowadzony z pól JUŻ policzonych w zbierz_stan (etap, werdykt bram, najbliższy
# termin, brief, decyzje/checkpoint, oś główna, liczniki dowodów/ryzyk/LEX/armaty,
# artefakty). Nadpisywany tylko gdy niesie substancję; pole DODATKOWE obok
# 'opis_pulpit' (most NIE redukuje stanu do 2–4 zdań — to robił dotąd pulpit HUB).
# UWAGA KANON 2.2: ta krotka MUSI pozostać identyczna z sync_back.POLA_SYNC
# (HUB) — to projekcja PŁASKA (kompatybilność wsteczna schematu 10-sekcyjnego);
# mapowanie na 17 sekcji 2.2 niesie POLA_SYNC_DO_SEKCJI_2_2 wyżej. NOWE pole
# 'stan_sprawy' wymaga dopisania po stronie HUB (sync_back.POLA_SYNC + render
# panelu ewidencji) — domknięcie HUB-front jest POZA ZAKRESEM tego zespołu.
POLA_SYNC = ("etap", "audyt_gate", "bramy", "lex_trace_ok",
             "artefakty", "liczba_artefaktow", "terminy", "inbox", "brief",
             "decyzje", "opis_pulpit", "stan_sprawy", "streszczenia", "kalendarz",
             # Sekcje ANALITYCZNE projektowane do paneli HUB (audyt pulpit, motyw A):
             "dowody", "ryzyka", "subsumpcja_kotwice", "warianty_pvp",
             "kandydaci_armaty", "linie_orzecznicze", "przepisy_bazowe",
             "orzecznictwo", "scoring",
             # Transformy kształtu + kalendarium (domknięcie motywu A):
             "armata_glowna", "armata_zapasowa", "synteza_strategiczna",
             "kontrargumenty", "kalendarium",
             # Sprawy powiązane (widżet pulpitu HUB — K10):
             "sprawy_powiazane",
             "sync_zrodlo", "zaktualizowano")

# Etapy logu nieinformujące o postępie merytorycznym (pomijane przy ustalaniu „etapu").
_ETAPY_GENERYCZNE = {"DanacoRejestr", "?", "", None}


def stempel_2_2(cel: dict, zmienione: "tuple | list" = ()) -> dict:
    """Domyka rekord sprawy do kontraktu vault 2.2 (MASTER §6.3) — ADDYTYWNIE.

    Idempotentny. Wykonuje trzy rzeczy, nigdy nie tracąc danych:
      1. `meta.schema_wersja:"2.2"` + `api_version:"4"` (sygnał wersji dla HUB/UI);
      2. dla KAŻDEJ z 17 sekcji 2.2 ustala `wymaga_uzupelnienia:bool` — True, gdy
         sekcja (po projekcji POLA_SYNC + jej mapowaniu na sekcje 2.2) jest pusta;
      3. NIE dopisuje pustych szkieletów sekcji ani nie nadpisuje istniejących
         danych — flaga `wymaga_uzupelnienia` żyje w `meta.sekcje_status[<sekcja>]`,
         więc projekcja płaska (POLA_SYNC) pozostaje nietknięta.

    `zmienione` (klucze właśnie zsynchronizowane) pozwala potraktować świeżo
    zasilone pola jako wypełnione nawet zanim render je zobaczy. Zwraca `cel`."""
    meta = cel.get("meta")
    if not isinstance(meta, dict):
        meta = {}
    meta["schema_wersja"] = VAULT_SCHEMA_WERSJA
    cel["api_version"] = VAULT_API_VERSION

    # Które z 17 sekcji 2.2 mają dane? Źródło: (a) sekcja obecna wprost w rekordzie
    # (np. 'terminy', 'dowody'), (b) płaskie pole POLA_SYNC zmapowane na sekcję
    # (POLA_SYNC_DO_SEKCJI_2_2), (c) pole właśnie zsynchronizowane (`zmienione`).
    zasilone: set[str] = set()
    zmien = set(zmienione or ())
    for pole, sekcja in POLA_SYNC_DO_SEKCJI_2_2.items():
        wart = cel.get(pole)
        if pole in zmien or (wart not in (None, "", [], {}, ())):
            zasilone.add(sekcja)
    for sekcja in VAULT_2_2_SEKCJE:
        wart = cel.get(sekcja)
        if sekcja in zmien or (wart not in (None, "", [], {}, ())):
            zasilone.add(sekcja)

    status = dict(meta.get("sekcje_status") or {})
    for sekcja in VAULT_2_2_SEKCJE:
        status[sekcja] = {"wymaga_uzupelnienia": sekcja not in zasilone}
    meta["sekcje_status"] = status
    cel["meta"] = meta
    return cel

# Markery blokady w LEX_TRACE — obecność oznacza, że prowenancja jest niepełna.
_MARKERY_BLOK = ("BRAK_TRACE", "NOT_FOUND", "NORMA_NOT_FOUND", "TEZA_NIESPOJNA", "BLOK")


def _slug_job(job_id: str) -> str:
    """Bezpieczna nazwa pliku z job_id — sanityzuje znaki niedopuszczalne w systemie
    plików (/, \\, spacje, NUL itp.). Oryginalne job_id pozostaje w polu 'id' rekordu
    JSON bez zmian; ta funkcja służy WYŁĄCZNIE do budowania ścieżek plików.
    Przykład: 'I C 136/26' → 'I_C_136-26' (zgodny z kanoniczny_folder)."""
    s = str(job_id).strip()
    s = re.sub(r'[/\\:*?"<>|\x00-\x1f]+', '-', s)
    s = re.sub(r'\s+', '_', s)
    return s or 'job'


def _teraz() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def _zapis_atomowy(p: Path, obj: Any) -> None:
    """Atomowy zapis JSON (tmp w tym samym katalogu → os.replace).

    os.replace z krótkim retry: klient synchronizacji (OneDrive) potrafi chwilowo
    trzymać uchwyt do pliku docelowego (przejściowy PermissionError) — trzy ponowne
    próby z odstępem usuwają to migotanie bez maskowania trwałych błędów."""
    p = Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=str(p.parent), suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, indent=2)
        for proba in range(4):
            try:
                os.replace(tmp, p)
                break
            except PermissionError:
                if proba == 3:
                    raise
                time.sleep(0.2 * (proba + 1))
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


# ── blokada międzyprocesowa pliku współdzielonego (vault.json) ──────────────
# HUB chroni swoje zapisy vaulta tylko blokadą WEWNĄTRZPROCESOWĄ (threading.Lock
# w serwer_hub.py) — niewidoczną dla procesu serwera MCP. Wyścig dwóch pisarzy
# (read-modify-write) gubiłby zmiany. Implementacja: wspólna danaco_wspolne/
# blokada.py (faza 5) — protokół `<vault>.lock` O_CREAT|O_EXCL,
# przejmowanie osieroconych, retry z wykładniczym backoffem (5 prób, 0,5 s → 8 s,
# jitter). Ten sam protokół implementuje serwer_hub.py po stronie HUB.
# Domyślny timeout rundy podniesiony do 10 s (§8.1: vault na OneDrive bywa
# wolny); env DANACO_LOCK_TIMEOUT_S pozostaje nadrzędny.
_LOCK_TIMEOUT_S = 10.0
_LOCK_PROBY = 5


def _lock_timeout_s() -> float:
    """Timeout rundy blokady (s): env DANACO_LOCK_TIMEOUT_S > domyślne
    _LOCK_TIMEOUT_S (delegacja do wspólnej danaco_wspolne/blokada.py)."""
    return lock_timeout_s(domyslny=_LOCK_TIMEOUT_S)


def _blokada_vault(vault_path: Path) -> BlokadaPliku:
    """Blokada vault.json z retry/backoffem wg §8.1. Moduł czyta stałe w chwili
    wywołania (testy mogą je obniżyć monkeypatchem)."""
    return BlokadaPliku(vault_path, timeout_s=_lock_timeout_s(),
                        proby=_LOCK_PROBY)


def _czytaj_json(p: Path) -> Any:
    try:
        return json.loads(Path(p).read_text(encoding="utf-8"))
    except (OSError, ValueError, TypeError, json.JSONDecodeError):
        return None


def _job_id(sygnatura: str) -> str:
    from rejestr import _bezpieczna_nazwa
    stamp = _teraz().replace(":", "-").replace("+", "_")
    return f"job_{stamp}_{_bezpieczna_nazwa(sygnatura)}_{secrets.token_hex(2)}"


# ── KONTRAKT NAZW KATALOGÓW AKT (HUB ↔ silnik) ──────────────────────────────
# Rozjazd nazw zrywa obieg zleceń: HUB zapisuje akta do `dane/<folder>/` i match
# w vault idzie po polu `folder`; silnik czyta `katalog_sprawy = sprawy_dir/<folder>`.
# Gdy HUB i silnik nazwą katalog inaczej, sync nie trafia w sprawę (BRAK_FOLDERU /
# BRAK_SPRAWY_W_VAULT) — po cichu. Domknięcie kontraktu: JEDNA reguła nazwy,
# liczona po obu stronach identycznie (HUB woła ją narzędziem hub_folder_kanoniczny;
# silnik używa wprost). Reguła = rejestr._bezpieczna_nazwa — ta sama, która już
# tworzy slug sygnatury w `_job_id` (np. 'II K 1329/24' → 'II_K_1329-24').
def kanoniczny_folder(sygnatura: str) -> str:
    """Kanoniczna nazwa katalogu sprawy = deterministyczny, bezpieczny slug sygnatury.
    JEDNO ŹRÓDŁO PRAWDY kontraktu nazw HUB↔silnik. Pusta sygnatura → 'sprawa'."""
    from rejestr import _bezpieczna_nazwa
    return _bezpieczna_nazwa(sygnatura)


def zgodnosc_folderu(case_folder: str, sygnatura: str) -> dict:
    """Czy nazwa katalogu jest zgodna z kontraktem (== kanoniczny_folder(sygnatura))?

    Czyni rozjazd nazw WYKRYWALNYM (zamiast cichego BRAK_FOLDERU/BRAK_SPRAWY_W_VAULT
    dalej w obiegu). Zwraca {ok, zgodny, kanoniczny, podany[, powod, wskazowka]}.
    Pusty `case_folder` jest „zgodny" (wywołujący użyje kanonicznego)."""
    kan = kanoniczny_folder(sygnatura)
    podany = (case_folder or "").strip()
    if not podany:
        return {"ok": True, "zgodny": True, "kanoniczny": kan, "podany": "",
                "uwaga": "BRAK_CASE_FOLDER — przyjmij kanoniczny"}
    zgodny = podany == kan
    out = {"ok": zgodny, "zgodny": zgodny, "kanoniczny": kan, "podany": podany}
    if not zgodny:
        out["powod"] = "ROZJAZD_NAZW_KATALOGU"
        out["wskazowka"] = (f"katalog '{podany}' ≠ kanoniczny '{kan}' dla sygnatury "
                            f"'{sygnatura}' — HUB i silnik muszą użyć tej samej nazwy "
                            f"(hub_folder_kanoniczny); rozjazd zrywa obieg zleceń")
    return out


# ── INBOX (operator → silnik) ───────────────────────────────────────────────
def zapisz_zlecenie(katalog_inbox: "str | Path | None", case_folder: str, sygnatura: str,
                    preset: str, *, parametry: Optional[dict] = None,
                    punkt_kontrolny: bool = False, job_id: Optional[str] = None) -> dict:
    """Tworzy zlecenie w skrzynce inbox (zwykle robi to HUB; tu też dla testów/CLI)."""
    if preset not in PRESETY:
        return {"ok": False, "powod": "NIEZNANY_PRESET", "preset": preset,
                "dozwolone": list(PRESETY)}
    katalog_inbox = _rozwiaz(katalog_inbox, "inbox")
    if katalog_inbox is None:
        return {"ok": False, "powod": "BRAK_KONFIGURACJI_HUB"}
    # Kontrakt nazw: brak case_folder → kanoniczny slug sygnatury (1:1). Podany,
    # ale niezgodny, zostaje (autorytet HUB), lecz wraca z ostrzeżeniem o rozjeździe.
    case_folder = (case_folder or "").strip() or kanoniczny_folder(sygnatura)
    zg = zgodnosc_folderu(case_folder, sygnatura)
    job_id = job_id or _job_id(sygnatura)
    zlecenie = {
        "id": job_id,
        "case_folder": case_folder,
        "sygnatura": sygnatura,
        "preset": preset,
        "parametry": parametry or {},
        "punkt_kontrolny": bool(punkt_kontrolny),
        "utworzono": _teraz(),
        "status": STATUS_NOWE,
    }
    _zapis_atomowy(Path(katalog_inbox) / f"{_slug_job(job_id)}.json", zlecenie)
    out = {"ok": True, "job_id": job_id, **zlecenie}
    if not zg["zgodny"]:
        out["ostrzezenie"] = zg["wskazowka"]
    return out


def _lease_zywy(zlecenie: dict) -> bool:
    """Czy zlecenie ma żywy lease (pole `lease_do` w przyszłości)? Brak albo
    nieczytelne `lease_do` = lease wygasły (przejmowalny — wzorzec osieroconych
    blokad, §8.2)."""
    surowe = str(zlecenie.get("lease_do") or "").strip()
    if not surowe:
        return False
    try:
        return datetime.fromisoformat(surowe) > datetime.now(timezone.utc).astimezone()
    except ValueError:
        return False


def inbox_lista(katalog_inbox: "str | Path | None" = None, *, tylko_nowe: bool = True) -> list:
    """Zlecenia ze skrzynki inbox (domyślnie tylko status=NOWE), pełne payloady.

    Faza 5 (§8.2): do listy wraca też zlecenie W_TOKU z WYGASŁYM lease — proces,
    który padł po podjęciu, nie zamraża zlecenia na zawsze (żywy lease nadal
    chroni przed podwójnym podjęciem).

    Bez argumentu ścieżka pochodzi z konfiguracji (hub_sciezki); nierozwiązana
    konfiguracja podnosi ValueError — celowo głośno, bo cicha pusta lista
    wyglądałaby jak „brak zleceń"."""
    d = _rozwiaz(katalog_inbox, "inbox")
    if d is None:
        raise ValueError("BRAK_KONFIGURACJI_HUB — ustaw DANACO_HUB_DIR albo podaj "
                         "katalog_inbox (zob. hub_plan / SKRZYNKA.md)")
    if not d.is_dir():
        return []
    out = []
    for p in sorted(d.glob("*.json")):
        z = _czytaj_json(p)
        if not isinstance(z, dict):
            continue
        z.setdefault("id", p.stem)
        status = z.get("status", STATUS_NOWE)
        if tylko_nowe and status != STATUS_NOWE:
            if not (status == STATUS_W_TOKU and not _lease_zywy(z)):
                continue
        out.append(z)
    return out


def inbox_odczytaj(katalog_inbox: "str | Path | None", job_id: str) -> Optional[dict]:
    """Treść pojedynczego zlecenia (lub None)."""
    d = _rozwiaz(katalog_inbox, "inbox")
    if d is None:
        return None
    z = _czytaj_json(d / f"{_slug_job(job_id)}.json")
    if isinstance(z, dict):
        z.setdefault("id", job_id)
        return z
    return None


# Czas lease zlecenia (s): jak długo podjęcie chroni przed podwójnym wykonaniem.
# Konfigurowalny env DANACO_LEASE_S; domyślnie 15 min (typowy preset mieści się
# z zapasem, a padły proces nie zamraża zlecenia na długo).
_LEASE_S = 900.0


def _lease_s() -> float:
    surowa = os.environ.get("DANACO_LEASE_S", "").strip()
    if surowa:
        try:
            v = float(surowa)
            if v > 0:
                return v
        except ValueError:
            pass
    return _LEASE_S


def _blokada_zlecenia(plik_zlecenia: Path) -> BlokadaPliku:
    """Blokada pliku zlecenia (poprawka B2): sekwencje read-check-write na
    `<job_id>.json` (podjęcie, potwierdzenie statusu) pod krótką blokadą
    plikową `<job_id>.json.lock` — bez niej dwa równoległe drenaże mogły
    podjąć TO SAMO zlecenie (oba czytały status NOWE przed zapisem W_TOKU)."""
    plik_zlecenia.parent.mkdir(parents=True, exist_ok=True)
    return BlokadaPliku(plik_zlecenia, timeout_s=3.0, proby=2,
                        backoff_start_s=0.2)


def _lease_przejety(z: Any) -> bool:
    """W3: czy zlecenie nosi ŻYWY lease INNEGO procesu? Wtedy nasz (wygasły)
    lease został przejęty — finalizacja naszym wynikiem jest spóźniona."""
    return (isinstance(z, dict) and z.get("status") == STATUS_W_TOKU
            and z.get("pid") not in (None, os.getpid()) and _lease_zywy(z))


def podejmij_zlecenie(katalog_inbox: "str | Path | None", job_id: str, *,
                      lease_s: Optional[float] = None,
                      sprawy_dir: "str | Path | None" = None) -> dict:
    """Podejmuje zlecenie z inbox z LEASE (faza 5): zapisuje do pliku
    zlecenia {status: W_TOKU, lease_do (= teraz + lease_s), pid, podjeto}.

    Reguły:
      - zlecenie z ŻYWYM lease nie jest podejmowane ({ok:False, powod:LEASE_AKTYWNY})
        — ochrona przed podwójnym wykonaniem przez dwa drenaże;
      - lease WYGASŁY (oraz status W_TOKU/PRZETWARZANE bez pola `lease_do` —
        spuścizna sprzed fazy 5) jest PRZEJMOWANY (`przejete: true`) — analogia
        do osieroconych blokad plikowych;
      - zlecenie zakończone (GOTOWE/BLAD) nie wraca do obiegu (ZLECENIE_ZAKONCZONE);
      - punkt kontrolny briefu (§8.4): preset `pismo` przy briefie NIEAKTUALNYM
        jest ODMAWIANY (BRIEF_NIEAKTUALNY) — pismo nie może powstać z briefu
        cofniętego późniejszymi zapisami faktów/strategii/cytatów/grafu; przy
        DO_AKCEPTACJI podjęcie przechodzi z ostrzeżeniem.

    WYMÓG IDEMPOTENCJI PRESETÓW: powtórka zlecenia po awarii w DOWOLNYM punkcie
    (po podjęciu, w trakcie sekwencji, między krokami finalizacji) musi być
    bezpieczna na poziomie skutków — zapis sekcji nadpisuje, `gate_audyt` jest
    czysty, `studio_draft` wersjonuje eksport. Nowy preset, który nie spełnia
    tego wymogu, łamie kontrakt obiegu (SKRZYNKA.md)."""
    d = _rozwiaz(katalog_inbox, "inbox")
    if d is None:
        return {"ok": False, "powod": "BRAK_KONFIGURACJI_HUB"}
    p = d / f"{_slug_job(job_id)}.json"
    # Poprawka B2: cała sekwencja read-check-write pod blokadą pliku zlecenia —
    # dwa równoległe drenaże nie mogą podjąć tego samego zlecenia (oba widziały
    # status NOWE/wygasły lease, zanim którykolwiek zapisał W_TOKU).
    blokada = _blokada_zlecenia(p)
    if not blokada.zajmij():
        return {"ok": False, "powod": "ZLECENIE_ZABLOKOWANE", "job_id": job_id,
                "lock": str(blokada.lock),
                "wskazowka": "inny przebieg operuje na zleceniu — pomiń je w tym drenażu"}
    try:
        z = _czytaj_json(p)
        if not isinstance(z, dict):
            return {"ok": False, "powod": "BRAK_ZLECENIA", "job_id": job_id}
        status = z.get("status", STATUS_NOWE)
        if status in (STATUS_GOTOWE, STATUS_BLAD):
            return {"ok": False, "powod": "ZLECENIE_ZAKONCZONE", "job_id": job_id,
                    "status": status}
        przejete = status in (STATUS_W_TOKU, STATUS_PRZETWARZANE)
        if przejete and _lease_zywy(z):
            return {"ok": False, "powod": "LEASE_AKTYWNY", "job_id": job_id,
                    "lease_do": z.get("lease_do"), "pid": z.get("pid"),
                    "wskazowka": "zlecenie wykonuje inny przebieg — pomiń je w tym drenażu"}

        ostrzezenie = None
        if z.get("preset") == "pismo":
            strazak = brief_dopusc_pismo(_rozwiaz(sprawy_dir, "sprawy_dir"),
                                         z.get("case_folder") or "",
                                         z.get("sygnatura") or "")
            if strazak is not None:
                if not strazak.get("ok"):
                    return {**strazak, "job_id": job_id}
                ostrzezenie = strazak.get("ostrzezenie")

        ile = _lease_s() if lease_s is None else float(lease_s)
        lease_do = (datetime.now(timezone.utc).astimezone()
                    + timedelta(seconds=ile)).isoformat(timespec="seconds")
        z.update({"status": STATUS_W_TOKU, "lease_do": lease_do,
                  "pid": os.getpid(), "podjeto": _teraz()})
        _zapis_atomowy(p, z)
    finally:
        blokada.zwolnij()
    out = {"ok": True, "job_id": job_id, "status": STATUS_W_TOKU,
           "lease_do": lease_do, "pid": z["pid"], "przejete": przejete,
           "preset": z.get("preset"), "case_folder": z.get("case_folder"),
           "sygnatura": z.get("sygnatura"), "parametry": z.get("parametry") or {},
           "punkt_kontrolny": bool(z.get("punkt_kontrolny"))}
    if ostrzezenie:
        out["ostrzezenie"] = ostrzezenie
    return out


def zakoncz_zlecenie(job_id: str, wynik: dict, case_folder: str,
                     sygnatura: str = "", *,
                     katalog_outbox: "str | Path | None" = None,
                     katalog_inbox: "str | Path | None" = None,
                     vault_path: "str | Path | None" = None,
                     sprawy_dir: "str | Path | None" = None) -> dict:
    """Finalizacja zlecenia w KOLEJNOŚCI WYMUSZONEJ KODEM (faza 5):

        1. zapis wyniku do outbox        — wynik utrwalony NAJPIERW,
        2. status zlecenia w inbox       — GOTOWE (BLAD, gdy wynik.status=BLAD),
        3. sync vault                    — odbicie stanu do UI (najtańsze do
                                           odtworzenia — dosyła je pojednaj_stan).

    Awaria w dowolnym punkcie jest bezpieczna pod warunkiem IDEMPOTENCJI presetów
    (zob. podejmij_zlecenie): pad przed (1) → lease wygaśnie i zlecenie zostanie
    przejęte, powtórka wykona preset ponownie na te same skutki; pad między (1)
    a (2) → wynik już w outboxie, powtórka nadpisze go identycznie i domknie
    status; pad po (2) → wynik i status domknięte, zaległy sync dosyła
    pojednaj_stan przy następnym drenażu. Wynik NIGDY nie ginie.

    Zwraca {ok, kroki: {outbox, inbox, sync}}; `ok=False` tylko gdy nie powiódł
    się zapis wyniku albo statusu — porażka samego syncu (np. VAULT_ZABLOKOWANY)
    nie unieważnia finalizacji (kroki.sync niesie powód)."""
    # W3: strażnik własności lease PRZED zapisem wyniku — gdy nasz lease wygasł
    # i zlecenie przejął inny przebieg (żywy lease, cudzy pid), spóźniona
    # finalizacja nie może nadpisać jego obiegu.
    d_inbox = _rozwiaz(katalog_inbox, "inbox")
    if d_inbox is not None:
        z = _czytaj_json(d_inbox / f"{_slug_job(job_id)}.json")
        if _lease_przejety(z):
            return {"ok": False, "powod": "LEASE_PRZEJETY", "job_id": job_id,
                    "pid": z.get("pid"), "lease_do": z.get("lease_do"),
                    "wskazowka": "zlecenie przejął inny przebieg — porzuć finalizację"}
    krok_outbox = outbox_zapisz(katalog_outbox, job_id, wynik)
    if not krok_outbox.get("ok"):
        return {"ok": False, "powod": "OUTBOX_NIEZAPISANY", "kroki": {"outbox": krok_outbox}}
    status_inbox = STATUS_BLAD if (wynik or {}).get("status") == "BLAD" else STATUS_GOTOWE
    krok_inbox = inbox_potwierdz(katalog_inbox, job_id, status_inbox)
    if not krok_inbox.get("ok"):
        return {"ok": False, "powod": "INBOX_NIEPOTWIERDZONY",
                "kroki": {"outbox": krok_outbox, "inbox": krok_inbox},
                "wskazowka": "wynik jest już w outboxie — powtórka finalizacji jest bezpieczna"}
    krok_sync = sync_vault(vault_path, sprawy_dir, case_folder, sygnatura or None)
    out = {"ok": True, "job_id": job_id,
           "kroki": {"outbox": krok_outbox, "inbox": krok_inbox, "sync": krok_sync}}
    if not krok_sync.get("ok"):
        out["wskazowka"] = ("sync vault nie powiódł się — wynik i status są domknięte, "
                            "deltę dośle hub_pojednaj przy następnym drenażu (§8.3)")
    return out


def inbox_potwierdz(katalog_inbox: "str | Path | None", job_id: str,
                    status: str = STATUS_GOTOWE) -> dict:
    """Zmienia status zlecenia (PRZETWARZANE/GOTOWE/BLAD) — zdejmuje je z listy NOWE.

    Status spoza słownika jest ODRZUCANY: literówka nie może trwale wyprowadzić
    zlecenia z obiegu w stanie, którego HUB nie zna."""
    status = (status or "").strip()
    if status not in STATUSY_POTWIERDZENIA:
        return {"ok": False, "powod": "NIEZNANY_STATUS", "status": status,
                "dozwolone": list(STATUSY_POTWIERDZENIA)}
    d = _rozwiaz(katalog_inbox, "inbox")
    if d is None:
        return {"ok": False, "powod": "BRAK_KONFIGURACJI_HUB"}
    p = d / f"{_slug_job(job_id)}.json"
    # Poprawka B2: read-modify-write statusu pod blokadą pliku zlecenia.
    blokada = _blokada_zlecenia(p)
    if not blokada.zajmij():
        return {"ok": False, "powod": "ZLECENIE_ZABLOKOWANE", "job_id": job_id,
                "lock": str(blokada.lock)}
    try:
        z = _czytaj_json(p)
        if not isinstance(z, dict):
            return {"ok": False, "powod": "BRAK_ZLECENIA", "job_id": job_id}
        # W3: rozjazd własności lease — zlecenie z ŻYWYM lease innego procesu
        # zostało przejęte (nasz lease wygasł); spóźniony status by je cofał.
        if _lease_przejety(z):
            return {"ok": False, "powod": "LEASE_PRZEJETY", "job_id": job_id,
                    "pid": z.get("pid"), "lease_do": z.get("lease_do"),
                    "wskazowka": "zlecenie przejął inny przebieg — porzuć finalizację"}
        z["status"] = status
        z["zaktualizowano"] = _teraz()
        _zapis_atomowy(p, z)
    finally:
        blokada.zwolnij()
    return {"ok": True, "job_id": job_id, "status": status}


# ── OUTBOX (silnik → operator) ──────────────────────────────────────────────
# Pola obowiązkowe rekordu artefaktu w outboxie. HUB renderuje listę artefaktów
# z tych pól; rekord niepełny psułby UI po cichu — odrzucamy go na wejściu.
ARTEFAKT_POLA = ("typ", "format", "sciezka", "sha256")
_SHA256_HEX = 64


def _waliduj_artefakty_outbox(artefakty: list) -> Optional[dict]:
    """Zwraca słownik błędu dla pierwszego wadliwego rekordu artefaktu, None gdy OK."""
    for i, a in enumerate(artefakty):
        if not isinstance(a, dict):
            return {"ok": False, "powod": "ZLY_TYP_ARTEFAKTY", "indeks": i,
                    "oczekiwano": "obiekt {typ, format, sciezka, sha256}"}
        braki = [k for k in ARTEFAKT_POLA if not str(a.get(k) or "").strip()]
        if braki:
            return {"ok": False, "powod": "NIEPELNY_ARTEFAKT", "indeks": i,
                    "braki": braki, "wymagane": list(ARTEFAKT_POLA)}
        sha = str(a.get("sha256", ""))
        if len(sha) != _SHA256_HEX or any(c not in "0123456789abcdef" for c in sha.lower()):
            return {"ok": False, "powod": "ZLY_SHA256_ARTEFAKTU", "indeks": i,
                    "sha256": sha}
    return None


def outbox_zapisz(katalog_outbox: "str | Path | None", job_id: str, wynik: dict) -> dict:
    """Zapisuje odpowiedź na zlecenie do skrzynki outbox (atomowo). HUB ją czyta.

    Schemat odpowiedzi jest EGZEKWOWANY (kontrakt SKRZYNKA.md): `status` z dozwolonego
    słownika, `artefakty` (jeśli są) jako lista KOMPLETNYCH rekordów
    {typ, format, sciezka, sha256[, wersja]} — sha256 to 64 znaki hex. Klucze kanoniczne
    `id`/`zakonczono` nadpisują wartości z `wynik` — nazwa pliku i pole `id` nie
    mogą się rozjechać."""
    d = _rozwiaz(katalog_outbox, "outbox")
    if d is None:
        return {"ok": False, "powod": "BRAK_KONFIGURACJI_HUB"}
    wynik = dict(wynik or {})
    if wynik.get("status") not in STATUSY_WYNIKU:
        return {"ok": False, "powod": "NIEZNANY_STATUS_WYNIKU",
                "status": wynik.get("status"), "dozwolone": list(STATUSY_WYNIKU)}
    if "artefakty" in wynik:
        if not isinstance(wynik["artefakty"], list):
            return {"ok": False, "powod": "ZLY_TYP_ARTEFAKTY",
                    "oczekiwano": "lista obiektów {typ, format, sciezka, sha256}"}
        blad = _waliduj_artefakty_outbox(wynik["artefakty"])
        if blad is not None:
            return blad
    rekord = {**wynik, "id": job_id, "zakonczono": _teraz()}
    sciezka = d / f"{_slug_job(job_id)}.json"
    _zapis_atomowy(sciezka, rekord)
    return {"ok": True, "job_id": job_id, "sciezka": str(sciezka)}


# ── maszyna stanów briefu (faza 5) ──────────────────────────────
# Stan briefu jest JAWNYM polem sekcji `orkiestracja` indexu:
#     brief: {wersja, hash (sha256 treści sekcji 'brief'), status, podstawa?}
# zamiast wyprowadzenia z samej obecności sekcji (`brief` ∧ ¬`pismo`).
# Przejścia (przeliczane leniwie w _brief_przelicz — bez hooka w rejestrze;
# odświeżenie następuje przy każdym zbierz_stan / brief_stan / brief_akceptuj):
#     zapis sekcji 'brief' (nowy hash)             → DO_AKCEPTACJI
#     brief_akceptuj (operator, preset akcept_brief) → ZAAKCEPTOWANY
#     późniejszy zapis sekcji wpływającej na brief  → NIEAKTUALNY
# Sekcje wpływające: SEKCJE_BRIEFU (po wersji_sekcji) + graf (po hashu treści).
BRIEF_ROBOCZY = "ROBOCZY"
BRIEF_DO_AKCEPTACJI = "DO_AKCEPTACJI"
BRIEF_ZAAKCEPTOWANY = "ZAAKCEPTOWANY"
BRIEF_NIEAKTUALNY = "NIEAKTUALNY"
SEKCJE_BRIEFU = ("fakty", "strategia", "cytaty")


def _hash_tresci(dane: Any) -> str:
    """Deterministyczny sha256 treści (kanoniczny JSON)."""
    try:
        s = json.dumps(dane, ensure_ascii=False, sort_keys=True)
    except (TypeError, ValueError):
        s = repr(dane)
    return hashlib.sha256(s.encode("utf-8")).hexdigest()


def _podstawa_briefu(idx: dict) -> dict:
    """Migawka podstawy briefu: wersje sekcji wpływających + hash grafu —
    utrwalana przy akceptacji; rozjazd = brief cofnięty (NIEAKTUALNY)."""
    wersje = idx.get("wersja_sekcji") or {}
    return {**{s: int(wersje.get(s, 0)) for s in SEKCJE_BRIEFU},
            "graf": _hash_tresci(idx.get("graf"))}


def _brief_przelicz(idx: dict) -> tuple[dict, bool]:
    """Przelicza stan maszyny briefu z indexu. Zwraca (stan, czy_zmieniony)."""
    stan = dict((idx.get("orkiestracja") or {}).get("brief")
                or {"wersja": 0, "hash": "", "status": BRIEF_ROBOCZY})
    sekcja = (idx.get("sekcje") or {}).get("brief")
    if sekcja is None:
        return stan, False
    h = _hash_tresci(sekcja.get("dane"))
    if h != stan.get("hash"):
        # nowy/zmieniony brief — niezależnie od stanu poprzedniego czeka na akceptację
        return {"wersja": int((idx.get("wersja_sekcji") or {}).get("brief", 0)),
                "hash": h, "status": BRIEF_DO_AKCEPTACJI}, True
    if stan.get("status") == BRIEF_ZAAKCEPTOWANY \
            and stan.get("podstawa") != _podstawa_briefu(idx):
        stan["status"] = BRIEF_NIEAKTUALNY
        return stan, True
    return stan, False


def _brief_odswiez(r) -> dict:
    """Odświeża stan briefu w `orkiestracja.brief` (zapis TYLKO przy zmianie —
    bez jałowego podbijania `zaktualizowano`, na którym opiera się pojednanie)."""
    idx = r._wczytaj_index()
    stan, zmiana = _brief_przelicz(idx)
    if not zmiana:
        return stan
    def _mut(idx: dict) -> dict:
        nowy, _ = _brief_przelicz(idx)   # przelicz na świeżym odczycie pod blokadą
        idx.setdefault("orkiestracja", {})["brief"] = nowy
        return nowy
    stan = r._zmodyfikuj(_mut)
    r.dopisz_log("BRIEF_STAN", etap="DanacoMost",
                 szczegoly={"status": stan["status"], "wersja": stan.get("wersja"),
                            "hash": (stan.get("hash") or "")[:12]})
    return stan


def brief_stan(case_dir: "str | Path", sygnatura: str) -> dict:
    """Aktualny (odświeżony) stan maszyny briefu sprawy."""
    from rejestr import DanacoRejestr
    r = DanacoRejestr(case_dir, sygnatura)
    if not r.istnieje():
        return {"ok": False, "powod": "BRAK_SPRAWY", "case_dir": str(case_dir)}
    return {"ok": True, **_brief_odswiez(r)}


def brief_akceptuj(case_dir: "str | Path", sygnatura: str) -> dict:
    """Akceptacja briefu przez operatora (preset `akcept_brief`): DO_AKCEPTACJI →
    ZAAKCEPTOWANY, z migawką podstawy (wersje sekcji wpływających + hash grafu).

    Odmowy: BRAK_BRIEFU (status ROBOCZY — nie ma czego akceptować),
    BRIEF_NIEAKTUALNY (podstawa briefu zmieniła się po jego powstaniu — najpierw
    regeneracja presetem `pismo`). Ponowna akceptacja ZAAKCEPTOWANEGO jest
    idempotentna."""
    from rejestr import DanacoRejestr
    r = DanacoRejestr(case_dir, sygnatura)
    if not r.istnieje():
        return {"ok": False, "powod": "BRAK_SPRAWY", "case_dir": str(case_dir)}
    stan = _brief_odswiez(r)
    if stan["status"] == BRIEF_ROBOCZY:
        return {"ok": False, "powod": "BRAK_BRIEFU",
                "wskazowka": "sekcja 'brief' jeszcze nie powstała (preset 'pismo')"}
    if stan["status"] == BRIEF_NIEAKTUALNY:
        return {"ok": False, "powod": "BRIEF_NIEAKTUALNY", "brief": stan,
                "wskazowka": "podstawa briefu (fakty/strategia/cytaty/graf) zmieniła "
                             "się po jego powstaniu — zregeneruj brief presetem 'pismo'"}
    if stan["status"] == BRIEF_ZAAKCEPTOWANY:
        return {"ok": True, "brief": stan, "idempotentne": True}
    def _mut(idx: dict) -> dict:
        nowy, _ = _brief_przelicz(idx)
        nowy["status"] = BRIEF_ZAAKCEPTOWANY
        nowy["podstawa"] = _podstawa_briefu(idx)
        idx.setdefault("orkiestracja", {})["brief"] = nowy
        return nowy
    stan = r._zmodyfikuj(_mut)
    r.dopisz_log("BRIEF_ZAAKCEPTOWANY", etap="DanacoMost",
                 szczegoly={"wersja": stan.get("wersja"),
                            "hash": (stan.get("hash") or "")[:12]})
    return {"ok": True, "brief": stan}


def _bezpieczny_case_dir(sprawy: "str | Path", case_folder: str) -> Optional[Path]:
    """Łączy katalog spraw z folderem sprawy BLOKUJĄC ucieczkę poza `sprawy`
    (path traversal, H2). `case_folder` musi być POJEDYNCZYM segmentem ścieżki:
    separatory, '.', '..' i bajt NUL są odrzucane, a wynik musi pozostać wewnątrz
    `sprawy`. Zwraca rozwiązaną ścieżkę albo None (wejście puste/niebezpieczne)."""
    cf = (case_folder or "").strip()
    if not cf or cf in (".", "..") or "/" in cf or "\\" in cf or "\x00" in cf:
        return None
    try:
        baza = Path(sprawy).resolve()
        kand = (baza / cf).resolve()
    except OSError:
        return None
    if kand != baza and baza not in kand.parents:
        return None
    return kand


def akta_lista(sprawy_dir: "str | Path | None", case_folder: str) -> dict:
    """Listuje akta (dokumenty wejściowe) w katalogu sprawy na wolumenie serwera —
    komplement uploadu HUB (HUB zapisuje pliki do sprawy/<case_folder>/; to narzędzie
    pozwala Claude potwierdzić/wyliczyć je z telefonu PRZED analizą). Pomija wewnętrzny
    rejestr `.danaco-rejestr/` i eksporty `danaco-canvas/`. Tylko odczyt (RO)."""
    sprawy = _rozwiaz(sprawy_dir, "sprawy_dir")
    if sprawy is None:
        return {"ok": False, "powod": "BRAK_KONFIGURACJI_HUB"}
    case_dir = _bezpieczny_case_dir(sprawy, case_folder)
    if case_dir is None or not case_dir.is_dir():
        return {"ok": False, "powod": "BRAK_FOLDERU_SPRAWY", "folder": case_folder}
    _wewnetrzne = {".danaco-rejestr", "danaco-canvas"}
    _ocr = {".jpg", ".jpeg", ".png", ".tif", ".tiff"}
    akta = []
    for p in sorted(case_dir.rglob("*")):
        if not p.is_file():
            continue
        rel = p.relative_to(case_dir)
        if rel.parts and rel.parts[0] in _wewnetrzne:
            continue
        try:
            rozmiar = p.stat().st_size
        except OSError:
            rozmiar = None
        akta.append({"nazwa": str(rel), "rozszerzenie": p.suffix.lower(),
                     "bajty": rozmiar, "ocr_potrzebny": p.suffix.lower() in _ocr})
    return {"ok": True, "folder": case_folder, "liczba": len(akta), "akta": akta}


def brief_dopusc_pismo(sprawy_dir: Optional[Path], case_folder: str,
                       sygnatura: str) -> Optional[dict]:
    """Strażnik presetu `pismo` (§8.4): None gdy sprawy nie da się ocenić (brak
    konfiguracji/indexu — brief dopiero powstanie); {ok:False, powod:
    BRIEF_NIEAKTUALNY} przy briefie cofniętym; {ok:True, ostrzezenie} przy
    DO_AKCEPTACJI (brief czeka na operatora, ponowny przebieg go nadpisze)."""
    if sprawy_dir is None or not case_folder:
        return None
    case_dir = _bezpieczny_case_dir(sprawy_dir, case_folder)
    if case_dir is None:
        return None
    stan = brief_stan(case_dir, sygnatura)
    if not stan.get("ok"):
        return None
    if stan["status"] == BRIEF_NIEAKTUALNY:
        return {"ok": False, "powod": "BRIEF_NIEAKTUALNY", "brief": stan,
                "wskazowka": "brief został cofnięty późniejszymi zapisami sekcji — "
                             "wymaga regeneracji i ponownej akceptacji operatora"}
    if stan["status"] == BRIEF_DO_AKCEPTACJI:
        return {"ok": True, "ostrzezenie": "BRIEF_CZEKA_NA_AKCEPTACJE — istniejący "
                                           "brief zostanie nadpisany nowym przebiegiem"}
    return {"ok": True}


# ── SYNC-BACK (.danaco-index → vault.json) ──────────────────────────────────
def _ostatni_etap(log: list) -> Optional[str]:
    for w in reversed(log or []):
        e = w.get("etap")
        if e in _ETAPY_GENERYCZNE:
            continue
        # Nazwy KOMPONENTOW/AGENTOW (DanacoWszczecie, DanacoTools, DanacoTerminy,
        # DanacoStudio...) to NIE sa etapy proceduralne sprawy — to nazwy modulow
        # logujacych. Pomijaj je, inaczej etap=nazwa agenta (smiec w banerze UI)
        # i NADPISUJE realny etap ustalony z akt przez ekstrakcje 'metadane'.
        if isinstance(e, str) and e[:6] == "Danaco" and e[6:7].isupper():
            continue
        return e
    return None


def _ma_blok(lex: Any) -> bool:
    try:
        s = json.dumps(lex, ensure_ascii=False)
    except (OSError, ValueError, TypeError, json.JSONDecodeError):
        return False
    return any(m in s for m in _MARKERY_BLOK)


def _ile(x: Any) -> int:
    """Liczność projekcji listowej/słownikowej (do liczników pulpitu). 0 dla
    pustych/skalarnych; dla dict liczy znany kontener listy (np. {'warianty':[...]})
    albo same wartości."""
    if isinstance(x, list):
        return len(x)
    if isinstance(x, dict):
        for _k in ("lista", "warianty", "tezy", "pozycje", "items"):
            _v = x.get(_k)
            if isinstance(_v, list):
                return len(_v)
        # słownik kontrargumentów {wymiar: [..]} → suma pozycji wymiarów
        if all(isinstance(_v, list) for _v in x.values()) and x:
            return sum(len(_v) for _v in x.values())
        return len(x)
    return 0


def _zbuduj_stan_sprawy(delta: dict) -> Optional[dict]:
    """W-degradacja-output-5: USTRUKTURYZOWANY, bogaty stan sprawy do pulpitu HUB.

    Składa rekord WYŁĄCZNIE z pól JUŻ policzonych w `delta` przez zbierz_stan —
    nic nie dolicza od nowa, nie sięga do akt, nie zmienia modelu prawnego. Daje
    pulpitowi materiał bogatszy niż 2–4 zdania `opis_pulpit`: etap, werdykt bram,
    najbliższy termin, stan briefu, oczekiwana decyzja operatora (checkpoint),
    teza osi głównej oraz LICZNIKI warstw analitycznych (dowody/ryzyka/kandydaci/
    LEX/PVP/kontra/artefakty).

    Zwraca None, gdy nie ma żadnej substancji (most NIE wstawia pustego szkieletu —
    rozdział autorytetu: stary, bogatszy rekord operatora nie jest gaszony pustką).
    Pole `opis_pulpit` (jeśli jest) wędruje obok — to NIE jest jego zamiennik."""
    out: dict = {}

    if delta.get("etap"):
        out["etap"] = delta["etap"]

    bramy = delta.get("bramy")
    if isinstance(bramy, dict) and bramy.get("werdykt"):
        out["audyt"] = {"werdykt": bramy.get("werdykt"),
                        "scoring": bramy.get("scoring"),
                        "zakres": bramy.get("zakres", "pelny")}

    # Najbliższy termin (lista 'terminy' jest już posortowana rosnąco po dacie).
    terminy = delta.get("terminy")
    if isinstance(terminy, list) and terminy:
        _t0 = terminy[0]
        out["najblizszy_termin"] = {"data": _t0.get("data"),
                                    "nazwa": _t0.get("label") or _t0.get("nazwa"),
                                    "rodzaj": _t0.get("rodzaj")}
        out["liczba_terminow"] = len(terminy)

    brief = delta.get("brief")
    if isinstance(brief, dict) and brief.get("status"):
        out["brief"] = {"status": brief.get("status"), "wersja": brief.get("wersja")}

    # Oczekiwana decyzja operatora (twardy checkpoint) — wprost na pulpit, by było
    # widać, że tok stoi na decyzji (nie „cisza").
    inbox = delta.get("inbox")
    if isinstance(inbox, dict) and inbox.get("stan"):
        out["oczekuje"] = {k: inbox.get(k) for k in ("stan", "punkt", "dozwolone")
                           if inbox.get(k) not in (None, "", [])}

    # Teza osi głównej (synteza strategiczna / armata) — jedno zdanie kierunku, ale
    # NIOSŁ JE JUŻ silnik (nie redukcja na pulpicie).
    arm = delta.get("armata_glowna")
    if isinstance(arm, dict) and (arm.get("tytul") or arm.get("uzasadnienie")):
        out["os_glowna"] = {"teza": arm.get("tytul") or arm.get("uzasadnienie"),
                            "ma_zapasowa": isinstance(delta.get("armata_zapasowa"), dict)}

    # Liczniki warstw analitycznych — pulpit pokazuje GŁĘBIĘ liczbowo zamiast ją
    # gubić (audyt pulpit, motyw A). Tylko warstwy realnie zasilone.
    liczniki = {}
    for _pole, _etk in (("dowody", "dowody"), ("ryzyka", "ryzyka"),
                        ("subsumpcja_kotwice", "subsumpcje"),
                        ("kandydaci_armaty", "kandydaci_armaty"),
                        ("warianty_pvp", "warianty_pvp"),
                        ("kontrargumenty", "kontrargumenty"),
                        ("linie_orzecznicze", "linie_orzecznicze"),
                        ("orzecznictwo", "orzecznictwo"),
                        ("przepisy_bazowe", "przepisy_bazowe")):
        _n = _ile(delta.get(_pole))
        if _n:
            liczniki[_etk] = _n
    if delta.get("liczba_artefaktow"):
        liczniki["artefakty"] = delta["liczba_artefaktow"]
    elif isinstance(delta.get("artefakty"), list) and delta["artefakty"]:
        liczniki["artefakty"] = len(delta["artefakty"])
    if liczniki:
        out["liczniki"] = liczniki

    if delta.get("lex_trace_ok") is not None:
        out["lex_trace_ok"] = delta["lex_trace_ok"]

    return out or None


def zbierz_stan(case_dir: str | Path, sygnatura: str) -> dict:
    """Buduje delta-rekord pól sync-back z `.danaco-index` sprawy (przez DanacoRejestr)."""
    from rejestr import DanacoRejestr
    r = DanacoRejestr(case_dir, sygnatura)
    if not r.istnieje():
        return {}
    proj = r.projekcja()
    delta: dict = {}

    etap = _ostatni_etap(r.odczytaj_log())
    if etap:
        delta["etap"] = etap

    audyt = r.odczytaj_sekcje("audyt")
    if isinstance(audyt, dict):
        bramki = audyt.get("bramki") or []
        delta["audyt_gate"] = {f"gate_{b.get('gate')}": b.get("status")
                               for b in bramki if "gate" in b}
        delta["bramy"] = {
            "werdykt": audyt.get("werdykt"),
            "scoring": audyt.get("scoring"),
            "blokady_krytyczne": audyt.get("blokady_krytyczne"),
            # audyt subsetem (np. ktore=[0]) jest jawnie oznaczony — UI nie pokaże
            # cząstkowego werdyktu jako pełnego
            "zakres": audyt.get("zakres", "pelny"),
        }

    # Ł6 — terminy do terminarza HUB: węzły czasu z magistrali (sekcja 'terminy'),
    # posortowane po dacie upływu, ograniczone do 20 najbliższych.
    # Schemat wpisu egzekwowany na moście: do terminarza HUB przechodzą wyłącznie
    # rekordy z datą upływu (jedno z pól dat) ORAZ nazwą — wpis bez daty lub bez
    # nazwy jest bezużyteczny w UI i nie jest synchronizowany.
    terminy = r.odczytaj_sekcje("terminy")
    if isinstance(terminy, list) and terminy:
        def _data(w):
            d = str(w.get("uplywa_dnia_roboczego") or w.get("uplywa_dnia")
                    or w.get("data_uplywu") or "")
            if d:
                return d
            # audyt v2 #14: forma {data_zdarzenia, termin_dni|miesiace} nie ma
            # pola daty — policz upływ tą samą logiką co magistrala (art. 165 §1
            # KPC), żeby termin nie zniknął z terminarza HUB (dot. wpisów sprzed
            # naprawy, utrwalonych jako surowy dict bez data_uplywu).
            if w.get("data_zdarzenia") and (w.get("termin_dni") or w.get("miesiace")):
                try:
                    from danaco_terminy.magistrala import wezel_czasu as _wc
                    return str(_wc(w).get("data_uplywu") or "")
                except Exception:
                    return ""
            return ""
        def _rodzaj(w):
            p = str(w.get("rodzaj") or w.get("profil") or w.get("kind") or "").lower()
            if "rozpraw" in p or "posiedzen" in p:
                return "rozprawa"
            if "oplat" in p or "wpis" in p:
                return "oplata"
            if "dorecz" in p:
                return "doreczenie"
            if "przypomn" in p:
                return "przypomnienie"
            return "termin"
        poprawne = [w for w in terminy
                    if isinstance(w, dict) and _data(w)
                    and str(w.get("nazwa") or w.get("tytul") or "").strip()]
        if poprawne:
            # Normalizacja do schematu czytanego przez HUB (data/label/kind), z
            # zachowaniem pól źródłowych (uplywa_*) dla kompatybilności. Audyt [12]:
            # bez 'data' terminarz/analityka HUB odrzuca wpis (isoRx, fromisoformat).
            znorm = []
            for w in sorted(poprawne, key=_data):
                nazwa = str(w.get("nazwa") or w.get("tytul") or "").strip()
                rodzaj = _rodzaj(w)
                znorm.append({**w,
                              "data": _data(w)[:10],
                              "label": nazwa,
                              "opis": w.get("opis") or nazwa,
                              "rodzaj": rodzaj,
                              "kind": rodzaj})
            delta["terminy"] = znorm[:20]

    if proj.get("lex_trace", 0) > 0:
        idx = r._wczytaj_index()
        delta["lex_trace_ok"] = not _ma_blok(idx.get("lex_trace"))

    eksporty = proj.get("eksporty") or []
    if eksporty:
        delta["artefakty"] = [{
            "typ": e.get("dokument"),
            "format": Path(e.get("sciezka", "")).suffix.lower().lstrip("."),
            "sciezka": e.get("sciezka"),
            "sha256": e.get("sha256"),
            "wersja": e.get("wersja"),
            # audyt v2 #40: rejestr.zarejestruj_eksport zapisuje 'data':_teraz();
            # bez przeniesienia jej do delty artefakt ląduje z pustą datą na końcu
            # sortowania w UI (operator nie wie, która wersja świeższa).
            "data": e.get("data") or e.get("data_utworzenia"),
        } for e in eksporty]
        delta["liczba_artefaktow"] = len(eksporty)

    # Punkt kontrolny briefu (faza 5, §8.4): stan z JAWNEJ maszyny stanów
    # (orkiestracja.brief), nie z samej obecności sekcji. zbierz_stan odświeża
    # maszynę (zapis sekcji wpływającej cofa akceptację → NIEAKTUALNY) i raportuje
    # do UI: DO_AKCEPTACJI → OCZEKUJE_AKCEPTACJI_BRIEFU (kontynuacja zleceniem
    # 'akcept_brief'), NIEAKTUALNY → BRIEF_NIEAKTUALNY (preset 'pismo' odmawia
    # startu na cofniętym briefie — zob. podejmij_zlecenie).
    stan_briefu = _brief_odswiez(r)
    if stan_briefu["status"] != BRIEF_ROBOCZY:
        delta["brief"] = {"status": stan_briefu["status"],
                          "wersja": stan_briefu.get("wersja"),
                          "hash": stan_briefu.get("hash")}
        if stan_briefu["status"] == BRIEF_DO_AKCEPTACJI:
            delta["inbox"] = {"stan": "OCZEKUJE_AKCEPTACJI_BRIEFU", "od": _teraz()}
        elif stan_briefu["status"] == BRIEF_NIEAKTUALNY:
            delta["inbox"] = {"stan": "BRIEF_NIEAKTUALNY", "od": _teraz()}

    # Twarde checkpointy operatora (WIODACA_LINIA / WERDYKT_SEDZIEGO): gdy tok stanął
    # na decyzji (sekcja `decyzje_operatora`), wystaw OCZEKUJE_DECYZJI do UI HUB, by
    # operator mógł zdecydować z telefonu (preset akcept_linia / akcept_werdykt).
    decyzje_op = r.odczytaj_sekcje("decyzje_operatora")
    if isinstance(decyzje_op, dict):
        oczek = next((p for p, d in decyzje_op.items()
                      if isinstance(d, dict) and d.get("status") == "OCZEKUJE"), None)
        if oczek:
            try:
                from danaco_orchestrator.orchestrator import CHECKPOINTY
                cfg = CHECKPOINTY.get(oczek, {}) or {}
            except Exception:  # noqa: BLE001
                import logging
                logging.getLogger("danaco.most").warning(
                    "CHECKPOINTY niedostepne dla punktu %r — sync bez metadanych "
                    "checkpointu", oczek, exc_info=True)
                cfg = {}
            delta["decyzje"] = {"punkt": oczek, "zrodlo": cfg.get("zrodlo"),
                                "co": cfg.get("co"), "dozwolone": cfg.get("decyzje", [])}
            if delta.get("inbox") is None:
                delta["inbox"] = {"stan": "OCZEKUJE_DECYZJI", "punkt": oczek,
                                  "zrodlo": cfg.get("zrodlo"),
                                  "dozwolone": cfg.get("decyzje", []), "od": _teraz()}

    # Presety rozszerzające (opis pulpitu, BOGATY stan sprawy, streszczenia, kalendarz):
    # sekcje indexu wystawiane do vault, by ich wynik trafił na kartę sprawy w HUB.
    # `stan_sprawy` (W-degradacja-output-5) — bogaty, ustrukturyzowany stan = mózg
    # panelu „Aktualny stan sprawy"; był zadeklarowany w POLA_SYNC, ale NIE emitowany
    # (luka „wymaga dopisania"). Domknięte: gdy producent (orchestrator) zapisze
    # sekcję `stan_sprawy`, projekcja przenosi ją do vault → panel ożywa.
    for _sek in ("opis_pulpit", "stan_sprawy", "streszczenia", "kalendarz"):
        _dane = r.odczytaj_sekcje(_sek)
        if _dane:
            delta[_sek] = _dane

    # ── Projekcja sekcji ANALITYCZNYCH indexu → pola strukturalne vault czytane
    # przez panele HUB (Dowody, Ryzyka, Subsumpcja, PVP, Kandydaci, LEX, Scoring).
    # Mapowanie 1:1 na kształt oczekiwany przez render; WYŁĄCZNIE niepuste — nie
    # nadpisujemy istniejących danych pustym szkieletem. Audyt pulpit-artefakty,
    # motyw A [27]. (armata_glowna/kontrargumenty/synteza wymagają transformacji
    # kształtu i są domykane osobno — tu pomijane, by nie wstawić niezgodnej formy.)
    # TOLERANCJA NAZW I KSZTAŁTÓW producentów (CRITICAL #1 audytu v2): ta sama sekcja
    # bywa zapisana RÓŻNIE zależnie od producenta — analiza_pelna (claude) vs komponent
    # in-process (strateg.py armata{armata_glowna}, ratio.py subsumpcje{lista}/
    # macierz_ryzyka{lista}/sciezki_wygrywajace, contra.py kontrargumenty{lista},
    # compas dokumenty). Czytamy WSZYSTKIE znane warianty nazw + kształt list|dict{lista}.
    def _sek_any(*nazwy):
        for _n in nazwy:
            _d = r.odczytaj_sekcje(_n)
            if _d not in (None, "", [], {}):
                return _d
        return None

    def _do_listy(x):
        if isinstance(x, list):
            return x
        if isinstance(x, dict):
            for _k in ("lista", "tezy", "decydujace", "warianty", "pozycje", "items"):
                _v = x.get(_k)
                if isinstance(_v, list) and _v:
                    return _v
        return []

    _dow = _do_listy(_sek_any("dowody", "dokumenty"))
    if _dow:
        delta["dowody"] = _dow
    _ryz = _do_listy(_sek_any("macierz_ryzyka", "ryzyka"))
    if _ryz:
        delta["ryzyka"] = _ryz
    _sub = _sek_any("subsumpcje", "subsumpcja_kotwice")
    _subl = _do_listy(_sub)
    if _subl:
        delta["subsumpcja_kotwice"] = _subl
    _pvp = _sek_any("pvp", "sciezki_wygrywajace")
    if _pvp not in (None, "", [], {}):
        delta["warianty_pvp"] = (_pvp if (isinstance(_pvp, dict) and _pvp.get("warianty"))
                                 else {"warianty": _do_listy(_pvp)})
    _kandl = _do_listy(_sek_any("kandydaci_armaty"))
    _lex = _sek_any("lex")
    if isinstance(_lex, dict):
        for _src, _dst in (("linie_orzecznicze", "linie_orzecznicze"),
                           ("przepisy_bazowe", "przepisy_bazowe"),
                           ("orzecznictwo_z_bazy", "orzecznictwo"),
                           ("orzecznictwo", "orzecznictwo")):
            if _lex.get(_src) and _dst not in delta:
                delta[_dst] = _lex[_src]
    _prog = _sek_any("prognoza_ilosciowa")
    if isinstance(_prog, dict) and _prog:
        delta["scoring"] = _prog

    # ── Transformy OBIEKTOWE (Armata/Synteza/Kontra) — render HUB czyta OBIEKT.
    # Obsługa OBU kształtów armaty: {glowna:[...]} (analiza_pelna) i
    # {armata_glowna:<węzeł>, armata_zapasowa:...} (strateg.py).
    _tezy_map = {}
    for _t in _subl:
        if isinstance(_t, dict) and _t.get("id"):
            _tezy_map[_t["id"]] = _t

    # armata-branch (dopełnienie #1, weryfikacja v2): węzeł z graf.sciezka_armaty
    # to {sciezka:[id...], sila, ogniw,...} BEZ tytul/uzasadnienie — treść jest w
    # WĘZŁACH grafu (po ID), a scal_kandydatow_armaty dokłada ją w ZAGNIEŻDŻONYM
    # ratio_ref. Wcześniej _armata_obj czytał tylko wierzch → None → armata_glowna/
    # zapasowa/synteza/kotwica NIGDY nie zasilały vault. Czytamy: wierzch ∨
    # ratio_ref ∨ rozwiązanie ścieżki po węzłach grafu.
    _graf_wezly = {}
    try:
        for _w in (idx.get("graf", {}) or {}).get("wezly", []):
            if isinstance(_w, dict) and _w.get("id"):
                _graf_wezly[_w["id"]] = _w
    except Exception:
        pass

    def _label_wezla(wid):
        _w = _graf_wezly.get(wid) or {}
        return str(_w.get("tresc") or _w.get("nazwa") or _w.get("teza")
                   or _w.get("opis") or _w.get("label") or wid or "")

    def _armata_obj(node):
        if not isinstance(node, dict):
            return None
        _rr = node.get("ratio_ref") if isinstance(node.get("ratio_ref"), dict) else {}
        _tyt = (node.get("nazwa") or node.get("teza") or node.get("tytul")
                or node.get("teza_glowna") or node.get("opis_sciezki")
                or _rr.get("tytul") or _rr.get("wariant") or "")
        _tre = (node.get("uzasadnienie") or node.get("tresc") or node.get("opis")
                or _rr.get("uzasadnienie") or "")
        _norma = node.get("norma") or _rr.get("norma") or _rr.get("norma_prawna")
        # Ścieżka grafu (sciezka_armaty) → zbuduj tytuł/uzasadnienie z łańcucha węzłów.
        _sl = node.get("sciezka")
        if (not _tyt or not _tre) and isinstance(_sl, list) and _sl:
            _labels = [_label_wezla(i) for i in _sl]
            if not _tyt:
                _tyt = _labels[-1]  # terminal łańcucha = konkluzja linii (skutek/teza)
            if not _tre:
                _tre = "Linia: " + " → ".join(_labels)
                if node.get("sila") is not None:
                    _tre += f" (siła {node.get('sila')}, {node.get('ogniw')} ogniw)"
        _o = {"tytul": str(_tyt), "uzasadnienie": str(_tre)}
        if _norma:
            _o["norma"] = _norma
        _teza_id = node.get("teza") or _rr.get("id") or _rr.get("wariant")
        _tt = _tezy_map.get(_teza_id) if _teza_id else None
        _kotw = (_tt or {}).get("kotwica") if isinstance(_tt, dict) else None
        if isinstance(_kotw, dict):
            _o["norma"] = _o.get("norma") or _kotw.get("norma")
            _o["kotwica_5el"] = {k: _kotw.get(k) for k in
                                 ("norma", "prog_uznania", "fakt", "dowod", "skutek") if _kotw.get(k)}
        return _o if (_o["tytul"] or _o["uzasadnienie"]) else None

    _arm = _sek_any("armata")
    _arm_g = _arm_z = None
    if isinstance(_arm, dict):
        if isinstance(_arm.get("glowna"), list) and _arm["glowna"]:
            _arm_g = _arm["glowna"][0]
            _arm_z = _arm["glowna"][1] if len(_arm["glowna"]) > 1 else None
        else:
            _arm_g = _arm.get("armata_glowna")
            _arm_z = _arm.get("armata_zapasowa")
        if not _kandl:
            _kandl = _do_listy(_arm.get("kandydaci") or _arm.get("kandydaci_armaty"))
    _ago = _armata_obj(_arm_g)
    if _ago:
        delta["armata_glowna"] = _ago
        delta["synteza_strategiczna"] = {"teza_glowna": _ago["tytul"] or _ago["uzasadnienie"]}
        _azo = _armata_obj(_arm_z)
        if _azo:
            delta["armata_zapasowa"] = _azo
    if _kandl:
        delta["kandydaci_armaty"] = _kandl

    def _wym(w):
        p = str(w or "").lower()
        if "dowod" in p:
            return "atak_dowodowy"
        if "proced" in p or "termin" in p or "zwlok" in p or "przewlek" in p:
            return "atak_proceduralny"
        if "chronolog" in p or "czas" in p:
            return "atak_chronologiczny"
        if "kompeten" in p or "wlasciw" in p:
            return "atak_kompetencyjny"
        if "aksjolog" in p or "zasad" in p:
            return "atak_aksjologiczny"
        return "atak_normatywny"
    _contra_l = _do_listy(_sek_any("kontrargumenty", "contra"))
    if _contra_l:
        _ko = {}
        for _c in _contra_l:
            if isinstance(_c, dict):
                _ko.setdefault(_wym(_c.get("wymiar_ataku") or _c.get("wymiar")), []).append({
                    "opis": _c.get("atak") or _c.get("opis") or _c.get("tresc") or _c.get("kontrargument") or "",
                    "riposta": _c.get("riposta") or _c.get("odpowiedz") or "",
                    "tresc": _c.get("atak") or _c.get("tresc") or "",
                    "ryzyko": _c.get("ryzyko") or _c.get("sila") or "",
                })
        if _ko:
            delta["kontrargumenty"] = _ko

    # ── Kalendarium (oś czasu HUB) wyprowadzone z opis_pulpit.ostatnie_zdarzenia —
    # parsujemy wiodącą datę. (Pełna oś dowodowa wymaga produkcji sekcji chronologii
    # w pipeline; to domknięcie zasila przynajmniej przebieg sprawy realnymi datami.)
    import re as _re
    _op = delta.get("opis_pulpit") or r.odczytaj_sekcje("opis_pulpit")
    if isinstance(_op, dict):
        _zd = _op.get("ostatnie_zdarzenia") or []
        _kal = []
        for _z in (_zd if isinstance(_zd, list) else []):
            _s = str(_z)
            _m = _re.search(r"(\d{4}-\d{2}-\d{2})", _s) or _re.search(r"(\d{2})[.\-/](\d{2})[.\-/](\d{4})", _s)
            if not _m:
                continue
            if _m.lastindex and _m.lastindex >= 3:
                _data = f"{_m.group(3)}-{_m.group(2)}-{_m.group(1)}"
            else:
                _data = _m.group(1)
            _zdarz = _s.replace(_m.group(0), "").lstrip(" —-–:·").strip()
            _kal.append({"data": _data, "zdarzenie": _zdarz or _s})
        if _kal:
            delta["kalendarium"] = _kal
        if _op.get("etap"):
            delta["etap"] = _op["etap"]

    # ── W-degradacja-output-5: bogaty, USTRUKTURYZOWANY stan sprawy na pulpit HUB.
    # Składany NA KOŃCU z pól już zebranych w delta (etap/bramy/terminy/brief/
    # decyzje/oś główna/liczniki) — daje pulpitowi materiał ponad 2–4 zdania
    # opis_pulpit, nic nie dolicza od nowa i nie tyka modelu prawnego. Dodatkowe
    # pole obok opis_pulpit (NIE zamiennik). Wstawiane tylko gdy niesie substancję.
    _ss = _zbuduj_stan_sprawy(delta)
    if _ss:
        delta["stan_sprawy"] = _ss

    return delta


def metadane_zapisz(vault_path: "str | Path | None", case_folder: str,
                    metadane: dict) -> dict:
    """Zapisuje metadane sprawy (ekstrahowane z akt na zlecenie operatora — preset
    'metadane') do banera rekordu vault.cases[].

    Wyłącznie pola z białej listy METADANE_POLA i wyłącznie wartości NIEPUSTE —
    pole nieustalone nie nadpisuje istniejącej wartości. Sekcja read-modify-write
    pod tą samą blokadą plikową co sync_vault."""
    vault_path = _rozwiaz(vault_path, "vault")
    if vault_path is None:
        return {"ok": False, "powod": "BRAK_KONFIGURACJI_HUB"}
    metadane = dict(metadane or {})
    # Pola płaskie banera (biała lista METADANE_POLA), tylko niepuste
    patch = {k: v for k, v in metadane.items()
             if k in METADANE_POLA and v not in (None, "")}
    # Pola zagnieżdżone sprawa_dane (biała lista SPRAWA_DANE_POLA) — przyjmij z
    # metadane['sprawa_dane'] LUB z płaskich kluczy o tych samych nazwach.
    sd_in = dict(metadane.get("sprawa_dane") or {})
    for k in SPRAWA_DANE_POLA:
        if k in metadane and k not in sd_in:
            sd_in[k] = metadane[k]
    sd_patch = {k: v for k, v in sd_in.items()
                if k in SPRAWA_DANE_POLA and v not in (None, "")}
    pominiete = sorted(set(metadane) - set(patch) - set(sd_patch) - {"sprawa_dane"})
    if not patch and not sd_patch:
        return {"ok": False, "powod": "BRAK_USTALONYCH_POL",
                "dozwolone": list(METADANE_POLA) + ["sprawa_dane:" + k for k in SPRAWA_DANE_POLA],
                "pominiete": pominiete}

    blokada = _blokada_vault(vault_path)
    if not blokada.zajmij():
        return {"ok": False, "powod": "VAULT_ZABLOKOWANY", "lock": str(blokada.lock)}
    try:
        v = _czytaj_json(vault_path)
        if not isinstance(v, dict) or "cases" not in v:
            return {"ok": False, "powod": "BRAK_VAULT", "vault": str(vault_path)}
        cel = next((c for c in v.get("cases", []) if c.get("folder") == case_folder), None)
        if cel is None:
            return {"ok": False, "powod": "BRAK_SPRAWY_W_VAULT", "folder": case_folder}
        cel.update(patch)
        if sd_patch:
            if not isinstance(cel.get("sprawa_dane"), dict):
                cel["sprawa_dane"] = {}
            cel["sprawa_dane"].update(sd_patch)   # setdefault+update — szkielet (status_sprawy…) zachowany
        cel["zaktualizowano"] = _teraz()
        _zapis_atomowy(vault_path, v)
    finally:
        blokada.zwolnij()
    return {"ok": True,
            "zapisane": sorted(patch) + ["sprawa_dane." + k for k in sorted(sd_patch)],
            "pominiete": pominiete, "folder": case_folder}


def sync_vault(vault_path: "str | Path | None", sprawy_dir: "str | Path | None",
               case_folder: str, sygnatura: Optional[str] = None) -> dict:
    """Odbija stan sprawy z `.danaco-index` do `vault.cases[]` (match po `folder`).

    Nadpisuje wyłącznie pola `POLA_SYNC`. Zwraca {ok, zmienione[], etap} lub {ok:False, powod}.
    """
    vault_path = _rozwiaz(vault_path, "vault")
    sprawy = _rozwiaz(sprawy_dir, "sprawy_dir")
    if vault_path is None or sprawy is None:
        return {"ok": False, "powod": "BRAK_KONFIGURACJI_HUB"}
    case_dir = _bezpieczny_case_dir(sprawy, case_folder)
    if case_dir is None or not case_dir.is_dir():
        wynik = {"ok": False, "powod": "BRAK_FOLDERU_SPRAWY", "folder": case_folder}
        # Diagnostyka rozjazdu nazw: gdy znamy sygnaturę, podpowiedz kanoniczną nazwę.
        if sygnatura:
            zg = zgodnosc_folderu(case_folder, sygnatura)
            if not zg["zgodny"]:
                wynik.update(powod="ROZJAZD_NAZW_KATALOGU", kanoniczny=zg["kanoniczny"],
                             wskazowka=zg["wskazowka"])
        return wynik

    # Sekcja read-modify-write pod blokadą międzyprocesową: bez niej zapis HUB-a
    # pomiędzy naszym odczytem a os.replace ginąłby (lost update) — i odwrotnie.
    blokada = _blokada_vault(vault_path)
    if not blokada.zajmij():
        return {"ok": False, "powod": "VAULT_ZABLOKOWANY", "lock": str(blokada.lock),
                "wskazowka": "inny proces trzyma vault.json mimo ponowień — uruchom "
                             "hub_pojednaj przy następnym drenażu (§8.3): delta zostanie "
                             "dosłana, nieudany sync to opóźnienie, nie utrata"}
    try:
        v = _czytaj_json(vault_path)
        if not isinstance(v, dict) or "cases" not in v:
            return {"ok": False, "powod": "BRAK_VAULT", "vault": str(vault_path)}
        cel = next((c for c in v.get("cases", []) if c.get("folder") == case_folder), None)
        if cel is None:
            return {"ok": False, "powod": "BRAK_SPRAWY_W_VAULT", "folder": case_folder}

        syg = sygnatura or cel.get("sygnatura") or ""
        delta = zbierz_stan(case_dir, syg)
        if not any(k in delta for k in POLA_SYNC
                   if k not in ("sync_zrodlo", "zaktualizowano")):
            return {"ok": True, "zmienione": [], "powod": "BRAK_STANU_DO_SYNC"}

        # odcisk stanu indexu z chwili syncu — podstawa pojednania (§8.3);
        # liczony PO zbierz_stan (odświeżenie maszyny briefu mogło zapisać index)
        odcisk = _odcisk_stanu(case_dir, syg)
        if odcisk is not None:
            delta["sync_zrodlo"] = odcisk
        delta["zaktualizowano"] = _teraz()
        zmienione = []
        for k in POLA_SYNC:
            if k in delta:
                cel[k] = delta[k]
                zmienione.append(k)
        # Domknięcie kontraktu vault 2.2 (MASTER §6.3): stempluje meta.schema_wersja
        # + api_version i przelicza wymaga_uzupelnienia per sekcja. Addytywne — nie
        # rusza projekcji płaskiej (POLA_SYNC) ani danych operatora.
        stempel_2_2(cel, zmienione)
        _zapis_atomowy(vault_path, v)
    finally:
        blokada.zwolnij()
    return {"ok": True, "zmienione": zmienione, "etap": delta.get("etap"), "folder": case_folder}


# ── POJEDNANIE STANU (faza 5) ───────────────────────────────────
def _odcisk_stanu(case_dir: "str | Path", sygnatura: str) -> Optional[dict]:
    """Odcisk stanu sprawy do pojednania: {zaktualizowano, wersja_sekcji} z
    `.danaco-index`. None gdy index nie istnieje albo jest nieczytelny."""
    from rejestr import DanacoRejestr
    r = DanacoRejestr(case_dir, sygnatura)
    if not r.istnieje():
        return None
    try:
        idx = r._wczytaj_index()
    except Exception:  # noqa: BLE001
        import logging
        logging.getLogger("danaco.most").warning(
            "Nie udalo sie odczytac indexu dla odcisku stanu (case_dir=%r) — "
            "pojednanie bez sync_zrodlo", str(case_dir), exc_info=True)
        return None
    return {"zaktualizowano": idx.get("zaktualizowano"),
            "wersja_sekcji": dict(idx.get("wersja_sekcji") or {})}


def pojednaj_stan(vault_path: "str | Path | None" = None,
                  sprawy_dir: "str | Path | None" = None) -> dict:
    """Pojednanie stanu (reconciliation, §8.3): porównuje `zaktualizowano` +
    `wersja_sekcji` KAŻDEJ sprawy z vault.cases[] z odciskiem `sync_zrodlo`
    utrwalonym przy ostatnim syncu i DOSYŁA brakujące delty (przez sync_vault →
    zbierz_stan). Pojedynczy nieudany sync przestaje być utratą stanu — jest
    najwyżej opóźnieniem do następnego drenażu.

    Uruchamiane na początku każdego drenażu skrzynki (pierwszy krok pętli w
    hub_plan) oraz zalecane po każdym VAULT_ZABLOKOWANY.

    Zwraca raport {sprawdzono, doslano[], pominieto[], bledy[]}."""
    vault_path = _rozwiaz(vault_path, "vault")
    sprawy = _rozwiaz(sprawy_dir, "sprawy_dir")
    if vault_path is None or sprawy is None:
        return {"ok": False, "powod": "BRAK_KONFIGURACJI_HUB"}
    v = _czytaj_json(vault_path)
    if not isinstance(v, dict) or "cases" not in v:
        return {"ok": False, "powod": "BRAK_VAULT", "vault": str(vault_path)}

    sprawdzono, doslano, pominieto, bledy = 0, [], [], []
    for c in v.get("cases", []):
        if not isinstance(c, dict):
            continue
        folder = str(c.get("folder") or "")
        if not folder:
            continue
        sprawdzono += 1
        case_dir = _bezpieczny_case_dir(sprawy, folder)
        if case_dir is None:
            pominieto.append({"folder": folder, "powod": "FOLDER_NIEBEZPIECZNY"})
            continue
        odcisk = _odcisk_stanu(case_dir, c.get("sygnatura") or "")
        if odcisk is None:
            pominieto.append({"folder": folder, "powod": "BRAK_INDEXU"})
            continue
        if c.get("sync_zrodlo") == odcisk:
            pominieto.append({"folder": folder, "powod": "AKTUALNY"})
            continue
        w = sync_vault(vault_path, sprawy, folder, c.get("sygnatura"))
        if not w.get("ok"):
            bledy.append({"folder": folder, "powod": w.get("powod")})
        elif w.get("zmienione"):
            doslano.append({"folder": folder, "zmienione": w["zmienione"]})
        else:
            pominieto.append({"folder": folder, "powod": "BRAK_STANU_DO_SYNC"})
    return {"ok": True, "sprawdzono": sprawdzono, "doslano": doslano,
            "pominieto": pominieto, "bledy": bledy}
