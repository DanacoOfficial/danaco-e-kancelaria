#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro v8.2.1 — kontroler.py
Twardy system wymuszenia jakości. Model MUSI uruchomić ten skrypt
przy każdym przejściu etapu i dostać PASS zanim przejdzie dalej.

Użycie:
    python skrypty/kontroler.py CP-0 stan.json          # Start sesji
    python skrypty/kontroler.py CP-1 stan.json           # Po analizie akt
    python skrypty/kontroler.py CP-2 stan.json           # Po porządkowaniu
    python skrypty/kontroler.py CP-3 stan.json           # Po strategii
    python skrypty/kontroler.py CP-4 stan.json           # Konsolidacja
    python skrypty/kontroler.py CP-5 stan.json           # Przed pismem
    python skrypty/kontroler.py CP-6 stan.json pismo.md  # Po piśmie
    python skrypty/kontroler.py LINT tekst.md             # Lint dowolnego tekstu
"""

import json
import re
import sys
from pathlib import Path
from typing import NamedTuple

# Import walidatorów — bezwzględna integracja kodowa
try:
    from walidator_orzecznictwa import run_validation as waliduj_orzecznictwo, SYG_PATTERN
    from walidator_pisma import lint as lint_pismo_deep, check_hallucination_markers, \
        check_doc_id_leaks, check_internal_markers, check_ungrounded_citations
    _WALIDATORY_LOADED = True
except ImportError:
    try:
        # Fallback: import z katalogu skrypty/
        sys.path.insert(0, str(Path(__file__).parent))
        from walidator_orzecznictwa import run_validation as waliduj_orzecznictwo, SYG_PATTERN
        from walidator_pisma import lint as lint_pismo_deep, check_hallucination_markers, \
            check_doc_id_leaks, check_internal_markers, check_ungrounded_citations
        _WALIDATORY_LOADED = True
    except ImportError:
        _WALIDATORY_LOADED = False


class Wynik(NamedTuple):
    punkt: str
    status: str  # PASS / FAIL / OSTRZEŻENIE
    opis: str


# ─── ZAKAZANE WZORCE (ARE) ────────────────────────────────────────────────────

ZAKAZANE_WZORCE = [
    (r"wymaga\s+weryfikacji", "odsyłanie operatora do weryfikacji"),
    (r"operator\s+powinien\s+sprawdzić", "odsyłanie operatora"),
    (r"należy\s+ustalić", "odsyłanie zamiast ustalenia"),
    (r"do\s+weryfikacji", "odsyłanie"),
    (r"zależy\s+od\s+interpretacji", "unikanie decyzji"),
    (r"można\s+rozważyć", "hedging zamiast decyzji"),
    (r"wydaje\s+się", "hedging"),
    (r"być\s+może", "hedging"),
    (r"nie\s+można\s+wykluczyć", "hedging"),
    (r"warto\s+zauważyć", "styl szkolny"),
]

ZAKAZANE_W_PISMIE = [
    (r"po\s+pierwsze.*po\s+drugie", "styl szkolny — wypunktowanie"),
    (r"na\s+wstępie\s+należy", "styl szkolny"),
    (r"niniejsze\s+pismo\s+ma\s+na\s+celu", "styl szkolny"),
    (r"przede\s+wszystkim\s+należy", "styl szkolny"),
    (r"^\s*[-•●▪]\s+", "wypunktowanie w uzasadnieniu"),
    (r"^\s*\d+\.\s+\w", "numerowana lista w uzasadnieniu"),
    (r"\bD\d{3}\b", "identyfikator techniczny dokumentu"),
    (r"\bDL-\d{3}\b", "identyfikator techniczny"),
    (r"\.pdf\b|\.docx\b|\.md\b", "nazwa pliku w piśmie"),
    (r"\bja\b.*\bwnoszę\b|\bmoim\s+zdaniem\b", "narracja pierwszoosobowa"),
]


def lint_tekst(tekst: str, tryb: str = "czat") -> list[Wynik]:
    """Sprawdza tekst pod kątem zakazanych wzorców."""
    wyniki = []
    tekst_lower = tekst.lower()

    for wzorzec, opis in ZAKAZANE_WZORCE:
        if re.search(wzorzec, tekst_lower):
            wyniki.append(Wynik("LINT", "FAIL", f"Zakazany wzorzec: {opis}"))

    if tryb == "pismo":
        for wzorzec, opis in ZAKAZANE_W_PISMIE:
            if re.search(wzorzec, tekst, re.MULTILINE | re.IGNORECASE):
                wyniki.append(Wynik("LINT-PISMO", "FAIL", f"Zakazane w piśmie: {opis}"))

    return wyniki


# ─── WALIDACJA STANU ──────────────────────────────────────────────────────────

def wczytaj_stan(sciezka: str) -> dict:
    """Wczytuje plik stanu sprawy."""
    try:
        with open(sciezka, "r", encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError) as e:
        return {"_blad": str(e)}


def cp0_start(stan: dict) -> list[Wynik]:
    """CP-0: Start sesji — czy fundamenty na miejscu."""
    wyniki = []

    # Reżim ustalony
    rezim = stan.get("rezim", "")
    if rezim in ("karny", "cywilny", "administracyjny"):
        wyniki.append(Wynik("CP-0.1", "PASS", f"Reżim ustalony: {rezim}"))
    else:
        wyniki.append(Wynik("CP-0.1", "FAIL", f"Reżim nie ustalony: '{rezim}'"))

    # Etap określony
    etap = stan.get("etap", "")
    if etap:
        wyniki.append(Wynik("CP-0.2", "PASS", f"Etap: {etap}"))
    else:
        wyniki.append(Wynik("CP-0.2", "FAIL", "Brak etapu pracy"))

    # Blokady aktywne
    blokady = stan.get("blokady_aktywne", 0)
    if blokady >= 12:
        wyniki.append(Wynik("CP-0.3", "PASS", f"Blokady aktywne: {blokady}/12"))
    else:
        wyniki.append(Wynik("CP-0.3", "FAIL", f"Brak pełnych blokad: {blokady}/12"))

    # Autonomia
    if stan.get("tryb_autonomiczny", False):
        wyniki.append(Wynik("CP-0.4", "PASS", "Tryb autonomiczny włączony"))
    else:
        wyniki.append(Wynik("CP-0.4", "OSTRZEŻENIE", "Tryb autonomiczny wyłączony"))

    return wyniki


def cp1_analiza(stan: dict) -> list[Wynik]:
    """CP-1: Po analizie akt — czy trzy przebiegi wykonane."""
    wyniki = []

    # Tabela pokrycia istnieje
    dokumenty = stan.get("dokumenty", [])
    if len(dokumenty) > 0:
        wyniki.append(Wynik("CP-1.1", "PASS", f"Tabela pokrycia: {len(dokumenty)} dokumentów"))
    else:
        wyniki.append(Wynik("CP-1.1", "FAIL", "Brak tabeli pokrycia — przebieg 1 nie wykonany"))

    # Każdy dokument rdzeniowy ma tryb DEEP
    rdzeniowe = [d for d in dokumenty if d.get("status") == "rdzeń"]
    deep = [d for d in rdzeniowe if d.get("tryb_odczytu") == "DEEP"]
    if rdzeniowe and len(deep) == len(rdzeniowe):
        wyniki.append(Wynik("CP-1.2", "PASS", f"Dokumenty rdzeniowe DEEP: {len(deep)}/{len(rdzeniowe)}"))
    elif rdzeniowe:
        wyniki.append(Wynik("CP-1.2", "FAIL", f"Dokumenty rdzeniowe bez DEEP: {len(rdzeniowe) - len(deep)}"))
    else:
        wyniki.append(Wynik("CP-1.2", "FAIL", "Brak identyfikacji dokumentów rdzeniowych"))

    # Analiza per dokument (przebieg 2)
    z_analiza = [d for d in dokumenty if d.get("analiza_szczegolowa")]
    if rdzeniowe and len(z_analiza) >= len(rdzeniowe):
        wyniki.append(Wynik("CP-1.3", "PASS", f"Analiza per dokument: {len(z_analiza)} dokumentów"))
    else:
        brak = len(rdzeniowe) - len(z_analiza) if rdzeniowe else 0
        wyniki.append(Wynik("CP-1.3", "FAIL", f"Przebieg 2 niekompletny: {brak} dokumentów bez analizy"))

    # Macierz twardych danych (przebieg 3)
    macierz = stan.get("macierz_twardych_danych", [])
    if len(macierz) > 0:
        wyniki.append(Wynik("CP-1.4", "PASS", f"Macierz twardych danych: {len(macierz)} wpisów"))
    else:
        wyniki.append(Wynik("CP-1.4", "FAIL", "Brak macierzy twardych danych — przebieg 3 nie wykonany"))

    # Oś chronologiczna
    chronologia = stan.get("os_chronologiczna", [])
    if len(chronologia) > 0:
        wyniki.append(Wynik("CP-1.5", "PASS", f"Oś chronologiczna: {len(chronologia)} zdarzeń"))
    else:
        wyniki.append(Wynik("CP-1.5", "FAIL", "Brak osi chronologicznej"))

    # Rejestr niespójności (może być pusty ale musi istnieć)
    if "rejestr_niespojnosci" in stan:
        n = len(stan["rejestr_niespojnosci"])
        wyniki.append(Wynik("CP-1.6", "PASS", f"Rejestr niespójności: {n} wpisów"))
    else:
        wyniki.append(Wynik("CP-1.6", "FAIL", "Brak rejestru niespójności"))

    # Mapa sprawy wygenerowana
    if stan.get("mapa_sprawy_wersja", 0) > 0:
        wyniki.append(Wynik("CP-1.7", "PASS", f"Mapa sprawy v{stan['mapa_sprawy_wersja']}"))
    else:
        wyniki.append(Wynik("CP-1.7", "FAIL", "Mapa sprawy nie wygenerowana"))

    return wyniki


def cp2_porzadkowanie(stan: dict) -> list[Wynik]:
    """CP-2: Po porządkowaniu — dekonstrukcja i argumenty."""
    wyniki = []

    # Dekonstrukcja stanowiska przeciwnika
    dekonstrukcja = stan.get("dekonstrukcja_przeciwnika", [])
    if len(dekonstrukcja) > 0:
        wyniki.append(Wynik("CP-2.1", "PASS", f"Dekonstrukcja: {len(dekonstrukcja)} twierdzeń zbadanych"))
    else:
        wyniki.append(Wynik("CP-2.1", "FAIL", "Brak dekonstrukcji stanowiska przeciwnika"))

    # Argumenty z subsumpcją
    argumenty = stan.get("rejestr_argumentow", [])
    if len(argumenty) > 0:
        wyniki.append(Wynik("CP-2.2", "PASS", f"Rejestr argumentów: {len(argumenty)}"))
    else:
        wyniki.append(Wynik("CP-2.2", "FAIL", "Brak argumentów w rejestrze"))

    # Subsumpcje merytoryczne (z konkretną normą)
    do_pisma = [a for a in argumenty if a.get("do_pisma") == "TAK"]
    z_subsumpcja = [a for a in do_pisma if a.get("subsumpcja") and a["subsumpcja"].get("norma", "?") != "?"]
    if do_pisma:
        if len(z_subsumpcja) == len(do_pisma):
            wyniki.append(Wynik("CP-2.3", "PASS", f"Subsumpcje kompletne: {len(z_subsumpcja)}/{len(do_pisma)}"))
        else:
            brak = len(do_pisma) - len(z_subsumpcja)
            wyniki.append(Wynik("CP-2.3", "FAIL", f"Argumenty bez subsumpcji: {brak}"))

    # Dwukierunkowy most dowodowy
    fakty = stan.get("fakty", [])
    z_contra = [f for f in fakty if f.get("dowod_contra")]
    if fakty:
        wyniki.append(Wynik("CP-2.4", "PASS" if len(z_contra) > 0 else "OSTRZEŻENIE",
                            f"Most dowodowy pro/contra: {len(z_contra)}/{len(fakty)} z contra"))

    return wyniki


def cp3_strategia(stan: dict) -> list[Wynik]:
    """CP-3: Po strategii — diagnostyka i ścieżki."""
    wyniki = []

    # Diagnostyka 7 warstw wykonana
    diagnostyka = stan.get("diagnostyka_warstwy", {})
    wykonane = sum(1 for v in diagnostyka.values() if v.get("wykonana"))
    if wykonane >= 7:
        wyniki.append(Wynik("CP-3.1", "PASS", f"Diagnostyka: {wykonane}/7 warstw"))
    else:
        wyniki.append(Wynik("CP-3.1", "FAIL", f"Diagnostyka niekompletna: {wykonane}/7 warstw"))

    # Ścieżki wygrywające
    sciezki = stan.get("sciezki_wygrywajace", [])
    if len(sciezki) >= 1:
        wyniki.append(Wynik("CP-3.2", "PASS", f"Ścieżki wygrywające: {len(sciezki)}"))
    else:
        wyniki.append(Wynik("CP-3.2", "FAIL", "Brak ścieżek wygrywających"))

    # Rekomendacja strategiczna
    if stan.get("rekomendacja_strategiczna"):
        wyniki.append(Wynik("CP-3.3", "PASS", "Rekomendacja strategiczna sformułowana"))
    else:
        wyniki.append(Wynik("CP-3.3", "FAIL", "Brak rekomendacji strategicznej"))

    # Zatwierdzenie operatora
    if stan.get("strategia_zatwierdzona"):
        wyniki.append(Wynik("CP-3.4", "PASS", "Strategia zatwierdzona przez operatora"))
    else:
        wyniki.append(Wynik("CP-3.4", "OSTRZEŻENIE", "Strategia niezatwierdzona — wymagane przed pismem"))

    return wyniki


def cp4_konsolidacja(stan: dict) -> list[Wynik]:
    """CP-4: Konsolidacja — 15 punktów."""
    wyniki = []

    lista = stan.get("lista_kontrolna", {})
    pozytywne = sum(1 for v in lista.values() if v is True)
    total = len(lista)

    if total >= 15 and pozytywne >= 15:
        wyniki.append(Wynik("CP-4.1", "PASS", f"Lista kontrolna: {pozytywne}/15"))
    else:
        wyniki.append(Wynik("CP-4.1", "FAIL", f"Lista kontrolna: {pozytywne}/{total} (wymagane 15/15)"))
        for k, v in lista.items():
            if not v:
                wyniki.append(Wynik("CP-4.1x", "FAIL", f"  Blokujący punkt: {k}"))

    # Walidacja krzyżowa: argumenty w stanie = argumenty w rejestrze
    arg_stan = len(stan.get("rejestr_argumentow", []))
    arg_snapshot = stan.get("metryki", {}).get("argumenty_total", 0)
    if arg_stan == arg_snapshot or arg_snapshot == 0:
        wyniki.append(Wynik("CP-4.2", "PASS", f"Spójność argumentów: {arg_stan}"))
    else:
        wyniki.append(Wynik("CP-4.2", "FAIL", f"Niespójność: rejestr={arg_stan}, metryki={arg_snapshot}"))

    # Mapa sprawy wygenerowana jako plik
    if stan.get("mapa_sprawy_plik"):
        wyniki.append(Wynik("CP-4.3", "PASS", "Mapa sprawy wygenerowana jako plik"))
    else:
        wyniki.append(Wynik("CP-4.3", "FAIL", "Mapa sprawy nie wygenerowana jako plik"))

    return wyniki


def cp5_przed_pismem(stan: dict) -> list[Wynik]:
    """CP-5: Przed pismem — materiał gotowy, autorytety przy argumentach,
    walidacja statusów orzecznictwa w rejestrze."""
    wyniki = []

    # Materiał do pisma istnieje
    material = stan.get("material_do_pisma", [])
    if len(material) >= 8:
        wyniki.append(Wynik("CP-5.1", "PASS", f"Materiał do pisma: {len(material)} akapitów"))
    elif len(material) > 0:
        wyniki.append(Wynik("CP-5.1", "OSTRZEŻENIE", f"Materiał do pisma: {len(material)} akapitów (zalecane 8-20)"))
    else:
        wyniki.append(Wynik("CP-5.1", "FAIL", "Brak materiału do pisma — obowiązkowy etap pośredni"))

    # Każdy argument główny/kluczowy ma autorytet
    argumenty = stan.get("rejestr_argumentow", [])
    glowne = [a for a in argumenty
              if a.get("do_pisma") == "TAK"
              and a.get("funkcja") in ("kluczowy", "główny")]
    z_autorytetem = [a for a in glowne if a.get("autorytet")]
    if glowne:
        if len(z_autorytetem) == len(glowne):
            wyniki.append(Wynik("CP-5.2", "PASS", f"Autorytety: {len(z_autorytetem)}/{len(glowne)}"))
        else:
            brak = len(glowne) - len(z_autorytetem)
            wyniki.append(Wynik("CP-5.2", "FAIL", f"Argumenty główne bez autorytetu: {brak}"))
            for a in glowne:
                if not a.get("autorytet"):
                    wyniki.append(Wynik("CP-5.2x", "FAIL",
                                        f"  Brak autorytetu: {a.get('tresc', '?')[:60]}"))

    # Strategia zatwierdzona
    if stan.get("strategia_zatwierdzona"):
        wyniki.append(Wynik("CP-5.3", "PASS", "Strategia zatwierdzona"))
    else:
        wyniki.append(Wynik("CP-5.3", "FAIL", "Strategia niezatwierdzona — nie można pisać"))

    # CP-4 przeszedł
    if stan.get("konsolidacja_pass"):
        wyniki.append(Wynik("CP-5.4", "PASS", "Konsolidacja zakończona (CP-4 PASS)"))
    else:
        wyniki.append(Wynik("CP-5.4", "FAIL", "Konsolidacja nie przeszła — nie można pisać"))

    # ── CP-5.5: Walidacja statusów orzecznictwa ──────────────────────────────
    # Bezwzględne wymaganie: żaden argument do_pisma=TAK nie może mieć
    # orzecznictwa ze statusem HIPOTEZA/NIEKOMPLETNE
    ALLOWED_LEX = {'ZWALIDOWANE', 'ZWALIDOWANE_WEB', 'DOSTARCZONE_OPERATOR'}
    FORBIDDEN_LEX = {'HIPOTEZA_ORZECZNICZA', 'HIPOTEZA_WEB', 'NIEKOMPLETNE'}

    args_do_pisma = [a for a in argumenty if a.get("do_pisma") == "TAK"]
    lex_issues_found = 0
    for a in args_do_pisma:
        lex_entries = a.get("lex_support", [])
        for lex in lex_entries:
            status = ''
            if isinstance(lex, dict):
                status = lex.get('status_walidacji', lex.get('status', ''))
            elif isinstance(lex, str) and 'HIPOTEZA' in lex.upper():
                status = 'HIPOTEZA_ORZECZNICZA'
            if status in FORBIDDEN_LEX:
                lex_issues_found += 1
                sig_info = lex.get('sygnatura', str(lex)[:60]) if isinstance(lex, dict) else str(lex)[:60]
                wyniki.append(Wynik("CP-5.5", "FAIL",
                    f"Orzecznictwo ze statusem {status} w argumencie do pisma: {sig_info}"))

    # Sprawdz tez rejestr_orzecznictwa jesli istnieje w stanie
    rejestr_orz = stan.get("rejestr_orzecznictwa", [])
    for entry in rejestr_orz:
        status = entry.get('status_walidacji', entry.get('status', ''))
        if status in FORBIDDEN_LEX and entry.get('przypisany_argument'):
            # Sprawdz czy przypisany argument jest do_pisma
            arg_id = entry.get('przypisany_argument')
            is_do_pisma = any(a.get('id') == arg_id and a.get('do_pisma') == 'TAK'
                              for a in argumenty)
            if is_do_pisma:
                lex_issues_found += 1
                wyniki.append(Wynik("CP-5.5", "FAIL",
                    f"Rejestr: {entry.get('sygnatura', '?')} status={status} "
                    f"przypisany do argumentu do pisma {arg_id}"))

    if lex_issues_found == 0:
        wyniki.append(Wynik("CP-5.5", "PASS",
            f"Walidacja orzecznictwa: brak hipotez/niekompletnych w argumentach do pisma"))

    # ── CP-5.6: Walidator orzecznictwa (pełny — jeśli załadowany) ────────────
    if _WALIDATORY_LOADED:
        matryca = stan.get("matryca_argumentowa", {"issues": args_do_pisma})
        if not matryca.get("issues"):
            matryca = {"issues": args_do_pisma}
        has_lex_entries = any(
            issue.get('lex_support') for issue in matryca.get('issues', [])
        )
        if has_lex_entries or rejestr_orz:
            try:
                refs_dir = stan.get("references_dir", "references")
                orz_result = waliduj_orzecznictwo(
                    matryca, refs_dir,
                    pleading_text=None,  # CP-5 = przed pismem
                    register=rejestr_orz or None,
                    state=stan,
                    allow_degraded=not bool(rejestr_orz),
                )
                if orz_result.get('pass'):
                    wyniki.append(Wynik("CP-5.6", "PASS",
                        f"Walidator orzecznictwa: {orz_result['verified_count']} zweryfikowanych"))
                else:
                    blocking = orz_result.get('blocking', [])
                    wyniki.append(Wynik("CP-5.6", "FAIL",
                        f"Walidator orzecznictwa: {len(blocking)} blokad"))
                    for b in blocking[:5]:
                        wyniki.append(Wynik("CP-5.6x", "FAIL",
                            f"  {b.get('status')}: {b.get('message', '?')[:80]}"))
            except Exception as e:
                wyniki.append(Wynik("CP-5.6", "OSTRZEŻENIE",
                    f"Walidator orzecznictwa — błąd: {str(e)[:80]}"))
        else:
            wyniki.append(Wynik("CP-5.6", "PASS",
                "Brak wpisów lex_support — walidacja orzecznictwa nie wymagana"))
    else:
        wyniki.append(Wynik("CP-5.6", "OSTRZEŻENIE",
            "Walidator orzecznictwa niedostępny (import failed)"))

    return wyniki


def cp6_po_pismie(stan: dict, tekst_pisma: str) -> list[Wynik]:
    """CP-6: Po piśmie — lint + walidacja halucynacji + orzecznictwo w piśmie."""
    wyniki = []

    # Lint zakazanych wzorców
    lint = lint_tekst(tekst_pisma, tryb="pismo")
    if not lint:
        wyniki.append(Wynik("CP-6.1", "PASS", "Lint pisma: czysto"))
    else:
        for l in lint:
            wyniki.append(l)

    # Minimalny rozmiar
    zdania = tekst_pisma.count(".") + tekst_pisma.count("!") + tekst_pisma.count("?")
    if zdania >= 30:
        wyniki.append(Wynik("CP-6.2", "PASS", f"Rozmiar pisma: ~{zdania} zdań"))
    else:
        wyniki.append(Wynik("CP-6.2", "OSTRZEŻENIE", f"Pismo krótkie: ~{zdania} zdań"))

    # Komparycja obecna
    if re.search(r"(powód|pozwany|sąd|sygnatura|skarżący)", tekst_pisma, re.IGNORECASE):
        wyniki.append(Wynik("CP-6.3", "PASS", "Komparycja obecna"))
    else:
        wyniki.append(Wynik("CP-6.3", "FAIL", "Brak komparycji"))

    # Petitum obecne
    if re.search(r"(wnoszę|wnosi|żąda|domaga się)", tekst_pisma, re.IGNORECASE):
        wyniki.append(Wynik("CP-6.4", "PASS", "Petitum obecne"))
    else:
        wyniki.append(Wynik("CP-6.4", "FAIL", "Brak petitum"))

    # ── CP-6.5: Głęboki lint anty-halucynacyjny (walidator_pisma.py) ─────────
    if _WALIDATORY_LOADED:
        rejestr_orz = stan.get("rejestr_orzecznictwa",
                               stan.get("rejestr_argumentow_lex", []))
        try:
            deep_result = lint_pismo_deep(tekst_pisma, strict=False, register=rejestr_orz or None)
            halluc_count = deep_result.get('counts', {}).get('hallucination', 0)
            blockers     = deep_result.get('counts', {}).get('blockers', 0)

            if halluc_count == 0:
                wyniki.append(Wynik("CP-6.5", "PASS",
                    "Anty-halucynacja: brak markerów hipotez, doc_id, wewnętrznych"))
            else:
                wyniki.append(Wynik("CP-6.5", "FAIL",
                    f"BLOKADA HALUCYNACJI: {halluc_count} wykrytych w piśmie"))
                for issue in deep_result.get('issues', []):
                    if issue['type'] in {
                        'hipoteza_in_pleading', 'doc_id_in_pleading',
                        'internal_marker_in_pleading',
                        'citation_not_in_register', 'citation_forbidden_status',
                    }:
                        wyniki.append(Wynik("CP-6.5x", "FAIL",
                            f"  [{issue['type']}] {issue['desc'][:90]}"))
        except Exception as e:
            wyniki.append(Wynik("CP-6.5", "OSTRZEŻENIE",
                f"Głęboki lint — błąd: {str(e)[:80]}"))
    else:
        # Fallback: podstawowe sprawdzenia inline
        _halluc_found = 0
        for pat in [r'HIPOTEZA[\s_]ORZECZNICZA', r'HIPOTEZA[\s_]WEB',
                    r'NIEKOMPLETNE', r'NIEZWALIDOWANE']:
            if re.search(pat, tekst_pisma, re.IGNORECASE):
                _halluc_found += 1
                wyniki.append(Wynik("CP-6.5", "FAIL",
                    f"Marker halucynacji w piśmie: {pat}"))
        for pat in [r'\bD\d{3}\b', r'\bDL-\d{3}\b', r'\bDOC_\d+\b']:
            if re.search(pat, tekst_pisma):
                _halluc_found += 1
                wyniki.append(Wynik("CP-6.5", "FAIL",
                    f"Identyfikator techniczny w piśmie: {pat}"))
        if _halluc_found == 0:
            wyniki.append(Wynik("CP-6.5", "PASS",
                "Anty-halucynacja (tryb fallback): brak markerów"))

    # ── CP-6.6: Walidator orzecznictwa — skan sygnatur w piśmie ─────────────
    if _WALIDATORY_LOADED:
        rejestr_orz = stan.get("rejestr_orzecznictwa",
                               stan.get("rejestr_argumentow_lex", []))
        matryca = stan.get("matryca_argumentowa", {"issues": []})
        refs_dir = stan.get("references_dir", "references")

        # Walidacja orzecznictwa wymaga rejestru lub bazy LEX.
        # Bez rejestru i bez bazy — nie mozna weryfikowac (OSTRZEZENIE, nie FAIL).
        has_register = bool(rejestr_orz)
        has_issues   = bool(matryca.get("issues"))

        if has_register or has_issues:
            try:
                orz_result = waliduj_orzecznictwo(
                    matryca, refs_dir,
                    pleading_text=tekst_pisma,
                    register=rejestr_orz or None,
                    state=stan,
                    allow_degraded=not has_register,  # degraded OK if no register
                )
                pleading_blocks = [r for r in orz_result.get('pleading_results', [])
                                   if r.get('severity') == 'BLOCK']
                if not pleading_blocks:
                    auth_count = sum(1 for r in orz_result.get('pleading_results', [])
                                     if r.get('status') == 'AUTHORIZED')
                    wyniki.append(Wynik("CP-6.6", "PASS",
                        f"Sygnatury w piśmie: {auth_count} autoryzowanych, 0 blokad"))
                else:
                    wyniki.append(Wynik("CP-6.6", "FAIL",
                        f"BLOKADA ORZECZNICTWA: {len(pleading_blocks)} sygnatur zablokowanych"))
                    for b in pleading_blocks[:5]:
                        wyniki.append(Wynik("CP-6.6x", "FAIL",
                            f"  {b.get('sygnatura', '?')}: {b.get('status')} — "
                            f"{b.get('message', '?')[:70]}"))
            except Exception as e:
                wyniki.append(Wynik("CP-6.6", "OSTRZEŻENIE",
                    f"Walidator orzecznictwa pisma — błąd: {str(e)[:80]}"))
        else:
            wyniki.append(Wynik("CP-6.6", "OSTRZEŻENIE",
                "Brak rejestru orzecznictwa i matrycy — walidacja sygnatur pominięta"))
    else:
        wyniki.append(Wynik("CP-6.6", "OSTRZEŻENIE",
            "Walidator orzecznictwa niedostępny — skan sygnatur pominięty"))

    return wyniki


# ─── RAPORT ───────────────────────────────────────────────────────────────────

def drukuj_raport(checkpoint: str, wyniki: list[Wynik]):
    """Drukuje raport z checkpointu."""
    fail = sum(1 for w in wyniki if w.status == "FAIL")
    warn = sum(1 for w in wyniki if w.status == "OSTRZEŻENIE")
    ok = sum(1 for w in wyniki if w.status == "PASS")

    print(f"\n{'=' * 60}")
    print(f"  KONTROLER — {checkpoint}")
    print(f"{'=' * 60}")

    for w in wyniki:
        ikona = "✅" if w.status == "PASS" else "❌" if w.status == "FAIL" else "⚠️"
        print(f"  {ikona} [{w.punkt}] {w.opis}")

    print(f"\n  WYNIK: {ok} PASS | {fail} FAIL | {warn} OSTRZEŻENIE")

    if fail > 0:
        print(f"\n  ██ BLOKADA — {fail} punktów nie przeszło.")
        print(f"  ██ NIE KONTYNUUJ. Napraw powyższe punkty.")
        print(f"\n  PASS: NIE")
    else:
        print(f"\n  ██ PASS: TAK — można kontynuować.")

    print(f"{'=' * 60}\n")

    return fail == 0


# ─── CLI ──────────────────────────────────────────────────────────────────────

def main():
    if len(sys.argv) < 2:
        print("Użycie: python skrypty/kontroler.py <CP-N> <stan.json> [pismo.md]")
        print("Checkpointy: CP-0, CP-1, CP-2, CP-3, CP-4, CP-5, CP-6, LINT")
        sys.exit(1)

    checkpoint = sys.argv[1].upper()

    if checkpoint == "LINT":
        if len(sys.argv) < 3:
            print("Użycie: python skrypty/kontroler.py LINT <plik.md>")
            sys.exit(1)
        tekst = Path(sys.argv[2]).read_text(encoding="utf-8")
        tryb = "pismo" if "--pismo" in sys.argv else "czat"
        wyniki = lint_tekst(tekst, tryb)
        ok = drukuj_raport("LINT", wyniki)
        sys.exit(0 if ok else 1)

    if len(sys.argv) < 3:
        print(f"Użycie: python skrypty/kontroler.py {checkpoint} <stan.json>")
        sys.exit(1)

    stan = wczytaj_stan(sys.argv[2])
    if "_blad" in stan:
        print(f"❌ Nie można wczytać stanu: {stan['_blad']}")
        sys.exit(1)

    checkpointy = {
        "CP-0": cp0_start,
        "CP-1": cp1_analiza,
        "CP-2": cp2_porzadkowanie,
        "CP-3": cp3_strategia,
        "CP-4": cp4_konsolidacja,
        "CP-5": cp5_przed_pismem,
    }

    if checkpoint == "CP-6":
        if len(sys.argv) < 4:
            print("Użycie: python skrypty/kontroler.py CP-6 stan.json pismo.md")
            sys.exit(1)
        tekst = Path(sys.argv[3]).read_text(encoding="utf-8")
        wyniki = cp6_po_pismie(stan, tekst)
    elif checkpoint in checkpointy:
        wyniki = checkpointy[checkpoint](stan)
    else:
        print(f"❌ Nieznany checkpoint: {checkpoint}")
        print(f"Dostępne: {', '.join(sorted(checkpointy.keys()))}, CP-6, LINT")
        sys.exit(1)

    ok = drukuj_raport(checkpoint, wyniki)
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
