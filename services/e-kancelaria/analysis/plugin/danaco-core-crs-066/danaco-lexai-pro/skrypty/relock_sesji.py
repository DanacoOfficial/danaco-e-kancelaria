#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro — session_relock.py  [v8.2.1]
ZABEZPIECZENIE SESJI — odświeżenie reżimu silnika w trakcie długiej sesji.

Cel: Model utrzymuje pełny stan sprawy przez całą wielogodzinną sesję.
Po każdej dłuższej fazie rozmowy, przed przejściem etapu, przed konsolidacją
i przed pismem — ZABEZPIECZENIE SESJI sprawdza stan i wydaje raport co brakuje.

Użycie:
    python skrypty/session_relock.py state.json register.json ledger.json
    python skrypty/session_relock.py state.json register.json ledger.json --pretty
    python skrypty/session_relock.py state.json --minimal
"""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path
from datetime import datetime

# ── Etapy i ich wymagania ────────────────────────────────────────────────────

ETAP_REQUIREMENTS = {
    "TRYB_ROZBIORU_SPRAWY": {
        "opis": "Rozbiór sprawy — czytanie, rozmowa, identyfikacja rdzenia",
        "artefakty": ["naglowek_sprawy", "dokumenty_started", "rejestr_argumentow_started"],
        "locki": [],
        "warunki_do_przejscia": ["materiał wstępnie rozpoznany", "rdzeń zidentyfikowany"],
    },
    "TRYB_ROZBUDOWY_AKT": {
        "opis": "Rozbudowa akt — nowe dokumenty, linia dowodowa, narracja",
        "artefakty": ["dokumenty", "rejestr_argumentow", "coverage"],
        "locki": ["CENTRAL_DOCUMENT"],
        "warunki_do_przejscia": ["brak nowych dokumentów do załadowania", "linia dowodowa kompletna"],
    },
    "TRYB_STRATEGIA": {
        "opis": "Strategia — KILLER_DISCOVERY, WINNING_PATHS, LITIGATION_DECISION",
        "artefakty": ["killer_discovery_result", "sciezki_wygrywajace", "rekomendacja_strategiczna"],
        "locki": ["FINAL_OPINION"],
        "warunki_do_przejscia": ["koncepcja zamknięta", "operator zatwierdził strategię"],
    },
    "TRYB_KONSOLIDACJA": {
        "opis": "Konsolidacja — MASTER registers finalizacja, MAPA_SPRAWY, KARTA_KONTROLNA",
        "artefakty": [
            "rejestr_argumentow_final",
            "dokumenty_final",
            "mapa_sprawy",
            "karta_kontrolna",
            "pre_pleading_full_check",
        ],
        "locki": ["FINAL_OPINION", "CENTRAL_DOCUMENT"],
        "warunki_do_przejscia": [
            "PRE-PLEADING_FULL_CHECK przeszedł",
            "MAPA_SPRAWY wygenerowana",
            "KARTA_KONTROLNA wygenerowana",
            "PACK_PISMO zbudowany",
        ],
    },
    "TRYB_PISMO": {
        "opis": "Pismo — sporządzenie pisma procesowego",
        "artefakty": ["pack_pismo", "karta_kontrolna", "mapa_sprawy"],
        "locki": ["FINAL_OPINION", "CENTRAL_DOCUMENT"],
        "warunki_do_przejscia": ["Gate 0–1 przeszły", "risk_matrix: brak KRYTYCZNYCH"],
    },
}

ETAP_ORDER = [
    "TRYB_ROZBIORU_SPRAWY",
    "TRYB_ROZBUDOWY_AKT",
    "TRYB_STRATEGIA",
    "TRYB_KONSOLIDACJA",
    "TRYB_PISMO",
]

CRITICAL_LOCKS = {"FINAL_OPINION", "CENTRAL_DOCUMENT", "REANALYSIS_AUDIT"}
HIGH_LOCKS     = {"ARGUMENT_ALREADY_PRESENT", "SOURCE_LOCK", "SOURCE_OR_SILENCE",
                  "NEGATIVE_CLAIM", "PUBLIC_VERIFICATION", "CASE_LAW", "VERIFIED_OUTPUT"}


def load_json(path: str) -> dict:
    return json.loads(Path(path).read_text(encoding="utf-8")) if path and Path(path).exists() else {}


def check_lock_system(state: dict) -> dict:
    blokady_aktywne = state.get("blokady_aktywne", {})
    critical_blocked = [lid for lid in CRITICAL_LOCKS
                        if not blokady_aktywne.get(lid, {}).get("unlocked", False)]
    high_blocked = [lid for lid in HIGH_LOCKS
                    if not blokady_aktywne.get(lid, {}).get("unlocked", False)]
    return {
        "critical_blocked": critical_blocked,
        "high_blocked": high_blocked,
        "all_critical_clear": len(critical_blocked) == 0,
    }


def analyze_register(register: dict) -> dict:
    args = register.get("argumenty", [])
    return {
        "total": len(args),
        "do_pisma_tak": sum(1 for a in args if a.get("do_pisma") == "TAK"),
        "wymagaja_reconstruction": sum(1 for a in args if a.get("reconstruction") == "wymagana"),
        "robocze": sum(1 for a in args if a.get("weryfikacja") == "ROBOCZY"),
        "killers": sum(1 for a in args if a.get("funkcja") == "killer"),
        "etap": register.get("etap_sesji", "nieznany"),
    }


def analyze_ledger(ledger: dict) -> dict:
    docs = ledger.get("dokumenty", [])
    return {
        "total": len(docs),
        "wgrane": sum(1 for d in docs if d.get("status") == "wgrany"),
        "brakujace": sum(1 for d in docs if d.get("status") == "brakujący"),
        "referowane": sum(1 for d in docs if d.get("status") == "referowany"),
        "zalaczniki": sum(1 for d in docs if d.get("rola_w_pismie") == "załącznik"),
        "zalaczniki_brakujace": sum(1 for d in docs
                                    if d.get("rola_w_pismie") == "załącznik"
                                    and d.get("status") == "brakujący"),
    }


def run_relock(state: dict, register: dict = None, ledger: dict = None) -> dict:
    etap = state.get("etap_sesji", "TRYB_ROZBIORU_SPRAWY")
    lock_check = check_lock_system(state)
    reg_stats = analyze_register(register) if register else None
    led_stats = analyze_ledger(ledger) if ledger else None

    req = ETAP_REQUIREMENTS.get(etap, {})
    missing_artefakty = []
    missing_warunki = []

    # Sprawdź artefakty etapu
    for art in req.get("artefakty", []):
        if not state.get(art):
            if register and art in ("rejestr_argumentow_started", "rejestr_argumentow",
                                    "rejestr_argumentow_final"):
                if not register.get("argumenty"):
                    missing_artefakty.append(art)
            elif ledger and art in ("dokumenty_started", "dokumenty",
                                     "dokumenty_final"):
                if not ledger.get("dokumenty"):
                    missing_artefakty.append(art)
            else:
                missing_artefakty.append(art)

    # Sprawdź wymagane locki dla etapu
    missing_locki = []
    for lock_req in req.get("locki", []):
        if lock_req in lock_check["critical_blocked"]:
            missing_locki.append(lock_req)

    # Warunki do przejścia
    for warunek in req.get("warunki_do_przejscia", []):
        if not state.get(f"warunek_{warunek.replace(' ', '_')}", False):
            missing_warunki.append(warunek)

    # Co nie wolno pominąć
    nie_wolno_pominac = []
    if etap in ("TRYB_KONSOLIDACJA", "TRYB_PISMO"):
        if reg_stats and reg_stats["wymagaja_reconstruction"] > 0:
            nie_wolno_pominac.append(
                f"{reg_stats['wymagaja_reconstruction']} argumentów wymaga RECONSTRUCTION ENGINE"
            )
        if led_stats and led_stats["zalaczniki_brakujace"] > 0:
            nie_wolno_pominac.append(
                f"{led_stats['zalaczniki_brakujace']} załączników do pisma nadal brakuje"
            )
        if lock_check["critical_blocked"]:
            nie_wolno_pominac.append(
                f"CRITICAL locki zablokowane: {', '.join(lock_check['critical_blocked'])}"
            )

    return {
        "timestamp": datetime.now().isoformat(),
        "etap_aktualny": etap,
        "opis_etapu": req.get("opis", ""),
        "lock_system": lock_check,
        "rejestr_argumentow": reg_stats,
        "dokumenty": led_stats,
        "missing_artefakty": missing_artefakty,
        "missing_locki": missing_locki,
        "missing_warunki": missing_warunki,
        "nie_wolno_pominac": nie_wolno_pominac,
        "gotowy_do_nastepnego_etapu": (
            len(missing_artefakty) == 0 and
            len(missing_locki) == 0 and
            lock_check["all_critical_clear"]
        ),
    }


def format_relock(result: dict) -> str:
    etap  = result["etap_aktualny"]
    opis  = result["opis_etapu"]
    locks = result["lock_system"]
    reg   = result["rejestr_argumentow"]
    led   = result["dokumenty"]
    ready = result["gotowy_do_nastepnego_etapu"]

    ready_icon = "✅ GOTOWY" if ready else "❌ NIEGOTOWY"
    idx = ETAP_ORDER.index(etap) + 1 if etap in ETAP_ORDER else "?"

    lines = [
        "",
        "╔══════════════════════════════════════════════════════════════════╗",
        "║                  ZABEZPIECZENIE SESJI — Danaco v8.2.1                   ║",
        "╚══════════════════════════════════════════════════════════════════╝",
        "",
        f"  Etap {idx}/5: {etap}",
        f"  Opis:  {opis}",
        f"  Czas:  {result['timestamp'][:19]}",
        "",
        f"  Stan:  {ready_icon} do przejścia do następnego etapu",
        "",
    ]

    # Lock System
    if locks["all_critical_clear"]:
        lines.append("  ✅ Lock System CRITICAL: wszystkie odblokowane")
    else:
        lines.append(f"  ⛔ Lock System CRITICAL zablokowane: {', '.join(locks['critical_blocked'])}")
    if locks["high_blocked"]:
        lines.append(f"  ⚠️  Lock HIGH zablokowane: {', '.join(locks['high_blocked'])}")
    lines.append("")

    # MASTER registers
    if reg:
        lines += [
            f"  MASTER_ARGUMENT_REGISTER:",
            f"    Argumentów łącznie:     {reg['total']}",
            f"    Do pisma (TAK):         {reg['do_pisma_tak']}",
            f"    Wymagają reconstruction:{reg['wymagaja_reconstruction']}",
            f"    Weryfikacja ROBOCZY:    {reg['robocze']}",
            f"    Killer arguments:       {reg['killers']}",
        ]
    else:
        lines.append("  ⚠️  MASTER_ARGUMENT_REGISTER: nie załadowany")

    if led:
        lines += [
            "",
            f"  MASTER_DOCUMENT_LEDGER:",
            f"    Dokumentów łącznie:     {led['total']}",
            f"    Wgrane:                 {led['wgrane']}",
            f"    Brakujące:              {led['brakujace']}",
            f"    Załączniki do pisma:    {led['zalaczniki']}",
            f"    Załączniki brakujące:   {led['zalaczniki_brakujace']}",
        ]
    else:
        lines.append("  ⚠️  MASTER_DOCUMENT_LEDGER: nie załadowany")

    # Braki
    if result["missing_artefakty"]:
        lines += ["", "  ❌ Brakujące artefakty etapu:"]
        for a in result["missing_artefakty"]:
            lines.append(f"     • {a}")

    if result["missing_locki"]:
        lines += ["", "  ⛔ Wymagane locki niezablokowane:"]
        for l in result["missing_locki"]:
            lines.append(f"     • {l}")

    if result["missing_warunki"]:
        lines += ["", "  ⚠️  Warunki do przejścia (niespełnione):"]
        for b in result["missing_warunki"]:
            lines.append(f"     • {b}")

    if result["nie_wolno_pominac"]:
        lines += ["", "  🚨 NIE WOLNO POMINĄĆ:"]
        for n in result["nie_wolno_pominac"]:
            lines.append(f"     • {n}")

    # Następny etap
    if etap in ETAP_ORDER:
        next_idx = ETAP_ORDER.index(etap) + 1
        if next_idx < len(ETAP_ORDER):
            lines += ["", f"  Następny etap: {ETAP_ORDER[next_idx]}"]
    lines.append("")
    return "\n".join(lines)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description="Danaco — ZABEZPIECZENIE SESJI")
    p.add_argument("state",    help="Plik state.json")
    p.add_argument("register", nargs="?", help="Plik MASTER_ARGUMENT_REGISTER (opcjonalny)")
    p.add_argument("ledger",   nargs="?", help="Plik MASTER_DOCUMENT_LEDGER (opcjonalny)")
    p.add_argument("--pretty", action="store_true", help="Czytelny output")
    p.add_argument("--minimal", action="store_true", help="Tylko kluczowe info")
    args = p.parse_args()

    state    = load_json(args.state)
    register = load_json(args.register) if args.register else None
    ledger   = load_json(args.ledger) if args.ledger else None

    result = run_relock(state, register, ledger)

    if args.pretty or args.minimal:
        print(format_relock(result))
    else:
        print(json.dumps(result, ensure_ascii=False, indent=2))

    sys.exit(0 if result["gotowy_do_nastepnego_etapu"] else 1)
