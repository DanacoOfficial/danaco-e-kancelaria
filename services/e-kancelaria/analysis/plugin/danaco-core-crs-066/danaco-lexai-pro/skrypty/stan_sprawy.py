#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro v8.2.1 — State Snapshot Manager

Serializacja i deserializacja pełnego stanu sprawy do/z JSON.
Umożliwia przywrócenie sesji po przerwie (cross-session persistence).

Usage:
    python skrypty/stan_sprawy.py save   --state state.json --register register.json --ledger ledger.json --output snapshot.json
    python skrypty/stan_sprawy.py load   --snapshot snapshot.json --pretty
    python skrypty/stan_sprawy.py verify --snapshot snapshot.json
    python skrypty/stan_sprawy.py diff   --old snapshot_old.json --new snapshot_new.json
"""

import json
import sys
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

# Schema path
SCHEMA_PATH = Path(__file__).parent.parent / "schematy" / "stan-sprawy.schema.json"

def load_json(path: str) -> dict:
    """Load JSON file with error handling."""
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        print(f"BŁĄD: Plik nie znaleziony: {path}", file=sys.stderr)
        sys.exit(1)
    except json.JSONDecodeError as e:
        print(f"BŁĄD: Nieprawidłowy JSON w {path}: {e}", file=sys.stderr)
        sys.exit(1)


def save_json(data: dict, path: str) -> None:
    """Save JSON file with proper formatting."""
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print(f"✅ Snapshot zapisany: {path}")


KLUCZE_ARGUMENTOW = ("argumenty", "arguments", "lista")
KLUCZE_DOKUMENTOW = ("dokumenty", "documents", "lista")


def wpisy_rejestru(dane, klucze: tuple) -> list:
    """Lista wpisów rejestru z listy albo ze słownika (format ArgumentRegister/DocumentLedger.to_dict
    i starszy angielski). Słownik bez żadnego ze znanych kluczy to błąd, nie pusty rejestr."""
    if isinstance(dane, list):
        return dane
    if not isinstance(dane, dict):
        raise ValueError(f"Rejestr musi być listą albo obiektem JSON, otrzymano {type(dane).__name__}")
    for klucz in klucze:
        if klucz in dane:
            wpisy = dane[klucz]
            if not isinstance(wpisy, list):
                raise ValueError(f"Pole rejestru '{klucz}' nie jest listą")
            return wpisy
    if not dane:
        return []
    raise ValueError(f"Nieznany format rejestru: brak pola {' / '.join(klucze)} "
                     f"(klucze: {', '.join(sorted(dane))})")


def build_snapshot(
    state: dict,
    register: list | dict,
    ledger: list | dict,
    numer_punktu_kontrolnego: int = 1
) -> dict:
    """Build a complete state snapshot from components."""
    
    # Extract register entries
    ar_entries = wpisy_rejestru(register, KLUCZE_ARGUMENTOW)
    dl_entries = wpisy_rejestru(ledger, KLUCZE_DOKUMENTOW)
    
    # Build locks status
    locks = state.get("locks", {})
    default_locks = {
        "FINAL_OPINION_LOCK": "AKTYWNY",
        "CENTRAL_DOCUMENT_LOCK": "AKTYWNY",
        "REANALYSIS_AUDIT": "AKTYWNY",
        "ARGUMENT_ALREADY_PRESENT_CHECK": "AKTYWNY",
        "SOURCE_LOCK_ENGINE": "AKTYWNY",
        "SOURCE_OR_SILENCE": "AKTYWNY",
        "NEGATIVE_CLAIM_PROTOCOL": "AKTYWNY",
        "PUBLIC_SOURCE_VERIFICATION": "AKTYWNY",
        "LEX_CASE_LAW_VALIDATOR": "AKTYWNY",
        "VERIFIED_OUTPUT_CONTRACT": "AKTYWNY",
        "AUTONOMOUS_RESOLUTION_LOCK": "AKTYWNY",
        "STATE_CONTINUITY_LOCK": "AKTYWNY",
    }
    locks_status = {k: locks.get(k, v) for k, v in default_locks.items()}
    
    # Count ARE metrics
    are_total = sum(1 for a in ar_entries if a.get("are_status"))
    are_confirmed = sum(1 for a in ar_entries if a.get("are_status") == "POTWIERDZONY")
    are_denied = sum(1 for a in ar_entries if a.get("are_status") == "ZAPRZECZONY")
    are_unavailable = sum(1 for a in ar_entries if a.get("are_status") == "NIEROZSTRZYGALNY")
    subsumpcje = sum(1 for a in ar_entries if a.get("subsumpcja") and all(
        a["subsumpcja"].get(k) for k in ("norma", "fakt", "dowod", "skutek")
    ))
    
    snapshot = {
        "version": "7.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "numer_punktu_kontrolnego": numer_punktu_kontrolnego,
        "etap": state.get("etap", "TRYB_ROZBIORU_SPRAWY"),
        "rezim": state.get("rezim", "NIEUSTALONE"),
        "profil": state.get("profil", "STANDARD"),
        "tryb_autonomiczny": state.get("tryb_autonomiczny", True),
        "naglowek_sprawy": state.get("naglowek_sprawy", {}),
        "rejestr_argumentow": ar_entries,
        "dokumenty": dl_entries,
        "locks_status": locks_status,
        "sciezki_kluczowe": state.get("sciezki_kluczowe", []),
        "sciezki_wygrywajace": state.get("sciezki_wygrywajace", {}),
        "rekomendacja_strategiczna": state.get("rekomendacja_strategiczna"),
        "lista_kontrolna": state.get("lista_kontrolna", {
            "total": 15,
            "passed": 0,
            "items": []
        }),
        "metryki": {
            "total_resolutions": are_total,
            "potwierdzony": are_confirmed,
            "zaprzeczony": are_denied,
            "material_niedostepny": are_unavailable,
            "lock11_violations": 0,
            "subsumpcje_kompletne": subsumpcje,
        },
        "ustalenia_kluczowe": state.get("ustalenia_kluczowe", []),
        "nastepny_krok": state.get("nastepny_krok", ""),
    }
    
    return snapshot


def verify_snapshot(snapshot: dict) -> tuple[bool, list[str]]:
    """Verify snapshot integrity and completeness."""
    errors = []
    warnings = []
    
    # Required fields
    required = ["version", "timestamp", "numer_punktu_kontrolnego", "etap", "rezim",
                "rejestr_argumentow", "dokumenty", "locks_status"]
    for field in required:
        if field not in snapshot:
            errors.append(f"Brak wymaganego pola: {field}")
    
    if errors:
        return False, errors
    
    # Version check
    if snapshot["version"] != "7.0":
        warnings.append(f"Wersja snapshotu: {snapshot['version']} — oczekiwana: 7.0")
    
    # Etap validation
    valid_etapy = [
        "TRYB_ROZBIORU_SPRAWY", "TRYB_ROZBUDOWY_AKT", "TRYB_STRATEGIA",
        "TRYB_KONSOLIDACJA", "TRYB_PISMO", "EMERGENCY"
    ]
    if snapshot["etap"] not in valid_etapy:
        errors.append(f"Nieprawidłowy etap: {snapshot['etap']}")
    
    # AR validation
    ar = snapshot.get("rejestr_argumentow", [])
    ar_ids = set()
    for entry in ar:
        ar_id = entry.get("ar_id", "")
        if ar_id in ar_ids:
            errors.append(f"Duplikat AR-ID: {ar_id}")
        ar_ids.add(ar_id)
        
        # ARE compliance check
        if entry.get("do_pisma") == "TAK":
            if not entry.get("are_status"):
                warnings.append(f"{ar_id}: do_pisma=TAK ale brak ARE_STATUS")
            if not entry.get("subsumpcja"):
                warnings.append(f"{ar_id}: do_pisma=TAK ale brak subsumpcji")
    
    # DL validation
    dl = snapshot.get("dokumenty", [])
    dl_ids = set()
    for entry in dl:
        dl_id = entry.get("dl_id", "")
        if dl_id in dl_ids:
            errors.append(f"Duplikat DL-ID: {dl_id}")
        dl_ids.add(dl_id)
    
    # Locks validation
    locks = snapshot.get("locks_status", {})
    expected_locks = 12
    if len(locks) < expected_locks:
        warnings.append(f"Locki: {len(locks)}/{expected_locks} — niepełny zestaw")
    
    # ARE metrics validation
    are = snapshot.get("metryki", {})
    if are.get("lock11_violations", 0) > 0:
        errors.append(f"LOCK 11 naruszenia: {are['lock11_violations']} — powinno być 0")
    
    all_issues = errors + [f"⚠ {w}" for w in warnings]
    return len(errors) == 0, all_issues


def diff_snapshots(old: dict, new: dict) -> dict:
    """Compare two snapshots and return differences."""
    diff = {
        "timestamp_old": old.get("timestamp"),
        "timestamp_new": new.get("timestamp"),
        "etap_change": None,
        "new_arguments": [],
        "removed_arguments": [],
        "new_documents": [],
        "lock_changes": [],
        "metryki_diff": {},
    }
    
    # Etap change
    if old.get("etap") != new.get("etap"):
        diff["etap_change"] = {
            "from": old.get("etap"),
            "to": new.get("etap")
        }
    
    # AR diff
    old_ar_ids = {a.get("ar_id") for a in old.get("rejestr_argumentow", [])}
    new_ar_ids = {a.get("ar_id") for a in new.get("rejestr_argumentow", [])}
    diff["new_arguments"] = list(new_ar_ids - old_ar_ids)
    diff["removed_arguments"] = list(old_ar_ids - new_ar_ids)
    
    # DL diff
    old_dl_ids = {d.get("dl_id") for d in old.get("dokumenty", [])}
    new_dl_ids = {d.get("dl_id") for d in new.get("dokumenty", [])}
    diff["new_documents"] = list(new_dl_ids - old_dl_ids)
    
    # Lock changes
    old_locks = old.get("locks_status", {})
    new_locks = new.get("locks_status", {})
    for lock_name in set(list(old_locks.keys()) + list(new_locks.keys())):
        old_val = old_locks.get(lock_name)
        new_val = new_locks.get(lock_name)
        if old_val != new_val:
            diff["lock_changes"].append({
                "lock": lock_name,
                "from": old_val,
                "to": new_val
            })
    
    # ARE metrics diff
    old_are = old.get("metryki", {})
    new_are = new.get("metryki", {})
    for key in set(list(old_are.keys()) + list(new_are.keys())):
        old_val = old_are.get(key, 0)
        new_val = new_are.get(key, 0)
        if old_val != new_val:
            diff["metryki_diff"][key] = {"from": old_val, "to": new_val}
    
    return diff


def pretty_print_snapshot(snapshot: dict) -> None:
    """Print snapshot in human-readable format."""
    print("╔══════════════════════════════════════════════════════════╗")
    print("║   STATE SNAPSHOT — Danaco LexAI Pro v8.2.1                ║")
    print("╚══════════════════════════════════════════════════════════╝")
    print()
    print(f"  Wersja:       {snapshot.get('version', '?')}")
    print(f"  Timestamp:    {snapshot.get('timestamp', '?')}")
    print(f"  Checkpoint:   #{snapshot.get('numer_punktu_kontrolnego', '?')}")
    print(f"  Etap:         {snapshot.get('etap', '?')}")
    print(f"  Reżim:        {snapshot.get('rezim', '?')}")
    print(f"  Profil:       {snapshot.get('profil', '?')}")
    print(f"  Autonomous:   {'ON' if snapshot.get('tryb_autonomiczny') else 'OFF'}")
    print()
    
    ar = snapshot.get("rejestr_argumentow", [])
    dl = snapshot.get("dokumenty", [])
    print(f"  Argumenty:    {len(ar)}")
    print(f"    Aktywne:    {sum(1 for a in ar if a.get('status') == 'aktywny')}")
    print(f"    Do pisma:   {sum(1 for a in ar if a.get('do_pisma') == 'TAK')}")
    print(f"  Dokumenty:    {len(dl)}")
    print(f"    Wgrane:     {sum(1 for d in dl if d.get('status') == 'wgrany')}")
    print(f"    Brakujące:  {sum(1 for d in dl if d.get('status') == 'brakujący')}")
    print()
    
    # Locks
    locks = snapshot.get("locks_status", {})
    unlocked = sum(1 for v in locks.values() if v == "ODBLOKOWANY")
    print(f"  Locki:        {unlocked}/{len(locks)} odblokowanych")
    for name, status in locks.items():
        icon = "✅" if status == "ODBLOKOWANY" else "⛔"
        print(f"    {icon} {name}")
    print()
    
    # ARE metrics
    are = snapshot.get("metryki", {})
    print(f"  ARE Metrics:")
    print(f"    Resolutions:  {are.get('total_resolutions', 0)}")
    print(f"    Potwierdzone: {are.get('potwierdzony', 0)}")
    print(f"    Niedostępne:  {are.get('material_niedostepny', 0)}")
    print(f"    Subsumpcje:   {are.get('subsumpcje_kompletne', 0)}")
    print(f"    LOCK 11:      {are.get('lock11_violations', 0)} naruszeń")
    print()
    
    # Pre-pleading check
    ppc = snapshot.get("lista_kontrolna", {})
    print(f"  PRE-PLEADING:  {ppc.get('passed', 0)}/{ppc.get('total', 15)}")
    print()
    
    print(f"  Następny krok: {snapshot.get('nastepny_krok', '(nie ustalony)')}")
    print()


def main():
    if len(sys.argv) < 2:
        print("Usage: stan_sprawy.py <save|load|verify|diff> [options]")
        sys.exit(1)
    
    command = sys.argv[1]
    
    if command == "save":
        # Parse args
        state_path = register_path = ledger_path = output_path = None
        checkpoint = 1
        i = 2
        while i < len(sys.argv):
            if sys.argv[i] == "--state":
                state_path = sys.argv[i + 1]; i += 2
            elif sys.argv[i] == "--register":
                register_path = sys.argv[i + 1]; i += 2
            elif sys.argv[i] == "--ledger":
                ledger_path = sys.argv[i + 1]; i += 2
            elif sys.argv[i] == "--output":
                output_path = sys.argv[i + 1]; i += 2
            elif sys.argv[i] == "--checkpoint":
                checkpoint = int(sys.argv[i + 1]); i += 2
            else:
                i += 1
        
        if not all([state_path, register_path, ledger_path, output_path]):
            print("BŁĄD: Wymagane: --state, --register, --ledger, --output")
            sys.exit(1)
        
        state = load_json(state_path)
        register = load_json(register_path)
        ledger = load_json(ledger_path)
        snapshot = build_snapshot(state, register, ledger, checkpoint)
        save_json(snapshot, output_path)
    
    elif command == "load":
        snapshot_path = None
        pretty = False
        i = 2
        while i < len(sys.argv):
            if sys.argv[i] == "--snapshot":
                snapshot_path = sys.argv[i + 1]; i += 2
            elif sys.argv[i] == "--pretty":
                pretty = True; i += 1
            else:
                i += 1
        
        if not snapshot_path:
            print("BŁĄD: Wymagane: --snapshot")
            sys.exit(1)
        
        snapshot = load_json(snapshot_path)
        if pretty:
            pretty_print_snapshot(snapshot)
        else:
            print(json.dumps(snapshot, ensure_ascii=False, indent=2))
    
    elif command == "verify":
        snapshot_path = None
        i = 2
        while i < len(sys.argv):
            if sys.argv[i] == "--snapshot":
                snapshot_path = sys.argv[i + 1]; i += 2
            else:
                i += 1
        
        if not snapshot_path:
            print("BŁĄD: Wymagane: --snapshot")
            sys.exit(1)
        
        snapshot = load_json(snapshot_path)
        valid, issues = verify_snapshot(snapshot)
        
        if valid:
            print("✅ Snapshot PRAWIDŁOWY")
        else:
            print("❌ Snapshot NIEPRAWIDŁOWY")
        
        for issue in issues:
            print(f"  {issue}")
        
        sys.exit(0 if valid else 1)
    
    elif command == "diff":
        old_path = new_path = None
        i = 2
        while i < len(sys.argv):
            if sys.argv[i] == "--old":
                old_path = sys.argv[i + 1]; i += 2
            elif sys.argv[i] == "--new":
                new_path = sys.argv[i + 1]; i += 2
            else:
                i += 1
        
        if not all([old_path, new_path]):
            print("BŁĄD: Wymagane: --old, --new")
            sys.exit(1)
        
        old = load_json(old_path)
        new = load_json(new_path)
        result = diff_snapshots(old, new)
        print(json.dumps(result, ensure_ascii=False, indent=2))
    
    else:
        print(f"BŁĄD: Nieznana komenda: {command}")
        sys.exit(1)


if __name__ == "__main__":
    main()
