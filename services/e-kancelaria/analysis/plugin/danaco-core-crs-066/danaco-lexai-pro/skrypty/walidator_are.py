#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro v8.2.1 — ARE Validator

Walidacja outputu modelu pod kątem compliance z AUTONOMOUS_RESOLUTION_ENGINE.
Wykrywa frazy zakazane, warunki zawieszające, brak rekomendacji, niedokończone analizy.

Usage:
    python skrypty/walidator_are.py --text "output modelu"
    python skrypty/walidator_are.py --file output.md
    python skrypty/walidator_are.py --register register.json
    python skrypty/walidator_are.py --snapshot snapshot.json --check-are
"""

import json
import re
import sys
from pathlib import Path
from typing import NamedTuple

# ─── ZAKAZANE FRAZY (LOCK 11) ───
# ARE zakazuje odsyłania operatora do pracy weryfikacyjnej.
# ARE NIE zakazuje oznaczeń statusu wynikających z Lock System (ROBOCZY, HIPOTEZA, etc.)

FORBIDDEN_PATTERNS = [
    # Odsyłanie operatora do samodzielnej weryfikacji
    (r"operator\s+powinien\s+(z)?weryfikować", "REFERAT", "Model sam weryfikuje i podaje wynik"),
    (r"wymaga\s+dalszego\s+sprawdzenia", "REFERAT", "Model sprawdza w LEX/aktach i podaje wynik"),
    (r"wymaga\s+weryfikacji\s+(przez\s+)?operatora", "REFERAT", "Model sam weryfikuje"),
    (r"należy\s+(z)?weryfikować", "REFERAT", "Model sam weryfikuje i podaje wynik"),
    (r"należy\s+sprawdzić", "REFERAT", "Model sprawdza i podaje wynik"),
    (r"należy\s+ustalić", "REFERAT", "Model sam ustala"),
    (r"proszę\s+(z)?weryfikować", "REFERAT", "Model sam weryfikuje"),
    (r"warto\s+sprawdzić", "REFERAT", "Model sprawdza i podaje wynik"),

    # Passywne rekomendacje (brak domknięcia)
    (r"warto\s+rozważyć", "BRAK_REKOMENDACJI", "Model rozważa i przedstawia wynik"),
    (r"można\s+rozważyć", "BRAK_REKOMENDACJI", "Model rekomenduje jedną opcję"),
    (r"do\s+rozważenia\s+(?:przez\s+)?operatora", "BRAK_REKOMENDACJI", "Model sam rozważa"),
    (r"opcje\s+(?:do\s+)?(?:wyboru|rozważenia)", "BRAK_REKOMENDACJI", "Model wybiera i uzasadnia"),
]

# Dozwolone wyjątki — Lock System ma priorytet
ALLOWED_EXCEPTIONS = [
    r"\[MATERIAŁ_NIEDOSTĘPNY",
    r"\[ROBOCZY\]",
    r"\[HIPOTEZA ROBOCZA\]",
    r"\[HIPOTEZA ORZECZNICZA\]",
    r"\[WYMAGA KONTROLI\]",
    r"NIEUSTALONE",
    r"Ścieżka\s+A",
    r"Ścieżka\s+B",
]


class Violation(NamedTuple):
    line: int
    text: str
    pattern: str
    violation_type: str
    suggestion: str


def validate_text(text: str) -> list[Violation]:
    """Validate text against ARE rules. Returns list of violations."""
    violations = []
    lines = text.split("\n")
    
    for line_num, line in enumerate(lines, 1):
        line_lower = line.lower().strip()
        if not line_lower:
            continue
        
        # Check if line is within an allowed exception block
        is_exception = any(re.search(pat, line, re.IGNORECASE) for pat in ALLOWED_EXCEPTIONS)
        if is_exception:
            continue
        
        for pattern, vtype, suggestion in FORBIDDEN_PATTERNS:
            match = re.search(pattern, line_lower)
            if match:
                violations.append(Violation(
                    line=line_num,
                    text=line.strip()[:120],
                    pattern=match.group(),
                    violation_type=vtype,
                    suggestion=suggestion,
                ))
    
    return violations


def validate_register(register_data: list | dict) -> dict:
    """Validate MASTER_ARGUMENT_REGISTER for ARE compliance."""
    if str(Path(__file__).resolve().parent) not in sys.path:
        sys.path.insert(0, str(Path(__file__).resolve().parent))
    from stan_sprawy import KLUCZE_ARGUMENTOW, wpisy_rejestru
    entries = wpisy_rejestru(register_data, KLUCZE_ARGUMENTOW)
    
    results = {
        "total": len(entries),
        "do_pisma_tak": 0,
        "with_are": 0,
        "with_subsumpcja": 0,
        "violations": [],
    }
    
    for entry in entries:
        ar_id = entry.get("ar_id", "?")
        do_pisma = entry.get("do_pisma", "NIE")
        
        if do_pisma == "TAK":
            results["do_pisma_tak"] += 1
            
            # Check ARE status
            are_status = entry.get("are_status")
            if are_status:
                results["with_are"] += 1
            else:
                results["violations"].append(
                    f"{ar_id}: do_pisma=TAK ale brak ARE_STATUS"
                )
            
            # Check subsumpcja
            sub = entry.get("subsumpcja")
            if sub and all(sub.get(k) for k in ("norma", "fakt", "dowod", "skutek")):
                results["with_subsumpcja"] += 1
            else:
                results["violations"].append(
                    f"{ar_id}: do_pisma=TAK ale subsumpcja niekompletna"
                )
    
    results["compliant"] = len(results["violations"]) == 0
    return results


def validate_snapshot_are(snapshot: dict) -> dict:
    """Validate ARE metrics in a state snapshot."""
    are = snapshot.get("metryki", {})
    
    results = {
        "lock11_violations": are.get("lock11_violations", -1),
        "total_resolutions": are.get("total_resolutions", 0),
        "subsumpcje_kompletne": are.get("subsumpcje_kompletne", 0),
        "issues": [],
    }
    
    if results["lock11_violations"] > 0:
        results["issues"].append(
            f"LOCK 11: {results['lock11_violations']} naruszeń — CRITICAL"
        )
    
    if results["lock11_violations"] == -1:
        results["issues"].append("Brak danych ARE metrics w snapshocie")
    
    # Check ARs in snapshot
    ar_results = validate_register(snapshot.get("rejestr_argumentow", []))
    results["register_compliance"] = ar_results
    
    results["compliant"] = (
        results["lock11_violations"] == 0
        and ar_results["compliant"]
        and len(results["issues"]) == 0
    )
    
    return results


def print_violations(violations: list[Violation]) -> None:
    """Pretty-print violations."""
    if not violations:
        print("✅ ARE COMPLIANCE: Brak naruszeń")
        return
    
    print(f"❌ ARE COMPLIANCE: {len(violations)} naruszeń")
    print()
    
    by_type = {}
    for v in violations:
        by_type.setdefault(v.violation_type, []).append(v)
    
    for vtype, items in by_type.items():
        print(f"  [{vtype}] — {len(items)} wystąpień:")
        for v in items:
            print(f"    Linia {v.line}: \"{v.text}\"")
            print(f"    Wzorzec: {v.pattern}")
            print(f"    Zamiast tego: {v.suggestion}")
            print()


def main():
    if len(sys.argv) < 2:
        print("Usage: walidator_are.py --text 'output' | --file output.md | --register register.json | --snapshot snapshot.json --check-are")
        sys.exit(1)
    
    i = 1
    while i < len(sys.argv):
        if sys.argv[i] == "--text":
            text = sys.argv[i + 1]
            violations = validate_text(text)
            print_violations(violations)
            sys.exit(1 if violations else 0)
        
        elif sys.argv[i] == "--file":
            path = sys.argv[i + 1]
            with open(path, "r", encoding="utf-8") as f:
                text = f.read()
            violations = validate_text(text)
            print_violations(violations)
            sys.exit(1 if violations else 0)
        
        elif sys.argv[i] == "--register":
            path = sys.argv[i + 1]
            data = json.loads(Path(path).read_text(encoding="utf-8"))
            results = validate_register(data)
            print(f"ARE Register Compliance:")
            print(f"  Total:        {results['total']}")
            print(f"  Do pisma:     {results['do_pisma_tak']}")
            print(f"  Z ARE:        {results['with_are']}")
            print(f"  Z subsumpcją: {results['with_subsumpcja']}")
            if results["violations"]:
                print(f"  Naruszenia:")
                for v in results["violations"]:
                    print(f"    ❌ {v}")
            else:
                print(f"  ✅ Brak naruszeń")
            sys.exit(0 if results["compliant"] else 1)
        
        elif sys.argv[i] == "--snapshot":
            path = sys.argv[i + 1]
            i += 2
            if i < len(sys.argv) and sys.argv[i] == "--check-are":
                data = json.loads(Path(path).read_text(encoding="utf-8"))
                results = validate_snapshot_are(data)
                print(f"ARE Snapshot Compliance:")
                print(f"  LOCK 11:      {results['lock11_violations']} naruszeń")
                print(f"  Resolutions:  {results['total_resolutions']}")
                print(f"  Subsumpcje:   {results['subsumpcje_kompletne']}")
                if results["issues"]:
                    for issue in results["issues"]:
                        print(f"  ❌ {issue}")
                if results["compliant"]:
                    print(f"  ✅ ARE COMPLIANT")
                else:
                    print(f"  ❌ ARE NON-COMPLIANT")
                sys.exit(0 if results["compliant"] else 1)
            continue
        
        i += 1


if __name__ == "__main__":
    main()
