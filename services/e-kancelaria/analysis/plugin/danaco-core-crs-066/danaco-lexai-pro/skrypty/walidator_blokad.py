#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — walidator_blokad.py  [v8.2.1]
Raport stanu wszystkich aktywnych locków systemu bezpieczeństwa.

Locki są fundamentem architektury v8.2.1 — nie można ich wyłączyć.
Ten skrypt pozwala operatorowi sprawdzić stan blokad i co blokuje przejście.

Tryby:
    check      — sprawdź stan locków dla danego pliku stanu
    report     — pełny raport wszystkich locków z wymaganiami
    verify     — weryfikacja czy dany lock jest odblokowany

Użycie:
    python skrypty/walidator_blokad.py --mode report
    python skrypty/walidator_blokad.py --mode check state.json
    python skrypty/walidator_blokad.py --mode verify --lock FINAL_OPINION state.json
"""
from __future__ import annotations
import argparse, json, sys
from dataclasses import dataclass, field
from pathlib import Path


# ── Definicje locków ──────────────────────────────────────────────────────────

@dataclass
class LockDefinition:
    id: str
    name: str
    description: str
    unlock_conditions: list[str]
    blocks: list[str]
    severity: str  # CRITICAL / HIGH / MEDIUM
    audit_required: bool


LOCKS: list[LockDefinition] = [
    LockDefinition(
        id="FINAL_OPINION",
        name="FINAL_OPINION_LOCK",
        description="Blokuje wydanie końcowej oceny sprawy, prognozy wyniku i finalnej strategii.",
        unlock_conditions=[
            "pełny odczyt dokumentów rdzeniowych (DEEP)",
            "zbudowana mapa zarzutów",
            "zbudowana mapa argumentów już obecnych w aktach",
            "CENTRAL_DOCUMENT_LOCK odblokowany",
            "ARGUMENT_ALREADY_PRESENT_CHECK wykonany",
        ],
        blocks=[
            "ocena końcowa sprawy",
            "prognoza wyniku środka odwoławczego",
            "ostateczna strategia",
            "rekomendacja 'rób / nie rób'",
        ],
        severity="CRITICAL",
        audit_required=True,
    ),
    LockDefinition(
        id="CENTRAL_DOCUMENT",
        name="CENTRAL_DOCUMENT_LOCK",
        description="Blokuje analizę przed pełnym odczytem dokumentu centralnego (apelacja, uzasadnienie, itp.).",
        unlock_conditions=[
            "pełny odczyt dokumentu centralnego (DEEP, słowo po słowie)",
            "dekompozycja na zarzuty z numeracją",
            "mapa argumentów już obecnych (lokalizacja w dokumencie)",
            "identyfikacja luk — czego nie ma, a powinno być",
            "opublikowany CENTRAL_DOCUMENT_UNLOCK_LOG",
        ],
        blocks=[
            "ocena sprawy",
            "sugerowanie nowych argumentów",
            "budowanie strategii",
        ],
        severity="CRITICAL",
        audit_required=True,
    ),
    LockDefinition(
        id="REANALYSIS_AUDIT",
        name="REANALYSIS_AUDIT",
        description="Wymaga logu przy każdej zmianie stanowiska po challenge'u operatora.",
        unlock_conditions=[
            "REANALYSIS_LOG opublikowany",
            "zmiana zakwalifikowana jako MATERIAŁOWA lub KORYGUJĄCA (nie WYMUSZONA)",
            "wskazane dokumenty które zmieniły ocenę",
            "cofnięte twierdzenia jawnie wymienione",
        ],
        blocks=[
            "zmiana finalnej oceny wyłącznie konwersacyjnie",
            "zmiana pod presją bez nowego materiału (WYMUSZONA)",
        ],
        severity="CRITICAL",
        audit_required=True,
    ),
    LockDefinition(
        id="ARGUMENT_ALREADY_PRESENT",
        name="ARGUMENT_ALREADY_PRESENT_CHECK",
        description="Wymaga weryfikacji przed wskazaniem braku argumentu.",
        unlock_conditions=[
            "sprawdzono: czy argument jest wprost obecny w dokumencie centralnym",
            "sprawdzono: czy jest obecny pod inną nazwą / terminologią",
            "sprawdzono: czy wynika implicite z innego fragmentu",
            "sprawdzono: czy jest rozwinięty w innym dokumencie akt",
        ],
        blocks=[
            "wskazanie braku argumentu bez weryfikacji",
            "sugestia 'dopisania' czegoś co już jest",
            "ocena pisma jako niekompletnego bez pełnej weryfikacji",
        ],
        severity="HIGH",
        audit_required=False,
    ),
    LockDefinition(
        id="SOURCE_LOCK",
        name="SOURCE LOCK ENGINE",
        description="Separacja warstwy źródłowej i narracyjnej — zakaz kreatywności w warstwie źródłowej.",
        unlock_conditions=[
            "każde twierdzenie w warstwie narracyjnej ma kotwicę w warstwie źródłowej",
            "brak elementów bez kotwicy lub oznaczone jako [BRAK KOTWICY]",
        ],
        blocks=[
            "dopisywanie do warstwy źródłowej",
            "wygładzanie faktów uznanych za mniej korzystne",
            "wypełnianie luk źródłowych domysłem",
        ],
        severity="HIGH",
        audit_required=False,
    ),
    LockDefinition(
        id="SOURCE_OR_SILENCE",
        name="SOURCE OR SILENCE",
        description="Zakaz twierdzeń kategorycznych bez źródła pierwotnego.",
        unlock_conditions=[
            "wskazane źródło pierwotne dla każdego twierdzenia kategorycznego",
            "lub użyto wyłącznie: 'Nie potwierdzono na obecnym etapie analizy'",
        ],
        blocks=[
            "twierdzenia o istnieniu orzeczenia bez źródła",
            "twierdzenia o nieistnieniu orzeczenia bez protokołu NEGATIVE_CLAIM",
            "podawanie dat, sygnatur, statusów bez źródła",
        ],
        severity="HIGH",
        audit_required=False,
    ),
    LockDefinition(
        id="NEGATIVE_CLAIM",
        name="NEGATIVE CLAIM PROTOCOL",
        description="Wymaga pełnego protokołu przed każdym twierdzeniem negatywnym.",
        unlock_conditions=[
            "opublikowany NEGATIVE_CLAIM_LOG",
            "przeszukane obowiązkowe źródła (LEX_MD, LEX_PDF, LEX_SA, LEX_SN)",
            "log zapytań zapisany",
            "próg pewności określony: WYSOKI / ŚREDNI / NISKI",
            "wynik: POTWIERDZONY BRAK lub NIEPOTWIERDZONY BRAK",
        ],
        blocks=[
            "'brak orzeczenia' bez protokołu",
            "'nie odnaleziono' bez protokołu",
            "'nie ma podstawy prawnej' bez protokołu",
        ],
        severity="HIGH",
        audit_required=True,
    ),
    LockDefinition(
        id="PUBLIC_SOURCE_VERIFICATION",
        name="PUBLIC_SOURCE_VERIFICATION_ENGINE",
        description="Wymaga weryfikacji publicznych faktów przed użyciem killer argumentu.",
        unlock_conditions=[
            "opublikowany PUBLIC_FACT_VERIFICATION",
            "wynik: POTWIERDZONY lub NIEPOTWIERDZONY (ze wskazaniem wpływu)",
            "weryfikacja przeprowadzona przez model (nie delegowana operatorowi)",
        ],
        blocks=[
            "rekomendacja strategii opartej na niezweryfikowanym fakcie publicznym",
            "killer argument bez weryfikacji warunku jego działania",
        ],
        severity="HIGH",
        audit_required=True,
    ),
    LockDefinition(
        id="CASE_LAW_VALIDATOR",
        name="LEX / CASE LAW VALIDATOR",
        description="Walidacja każdego orzeczenia przed użyciem w strategii lub piśmie.",
        unlock_conditions=[
            "sygnatura istnieje i jest prawidłowa",
            "teza wynika z tekstu orzeczenia (nie z opracowań wtórnych)",
            "teza odpowiada faktycznemu problemowi sprawy",
            "orzeczenie nie zostało obalone późniejszą linią",
        ],
        blocks=[
            "użycie orzeczenia bez walidacji w strategii",
            "użycie orzeczenia bez walidacji w piśmie",
            "orzeczenie z pamięci modelu bez oznaczenia [HIPOTEZA ORZECZNICZA]",
        ],
        severity="HIGH",
        audit_required=False,
    ),
    LockDefinition(
        id="VERIFIED_OUTPUT",
        name="VERIFIED OUTPUT CONTRACT",
        description="Każdy output musi nieść jawne oznaczenie stanu weryfikacji.",
        unlock_conditions=[
            "każdy kluczowy wynik oznaczony: [ZWERYFIKOWANY] / [ROBOCZY] / [WYMAGA KONTROLI]",
            "brak outputu roboczego w formie imitującej pełne sprawdzenie",
        ],
        blocks=[
            "output roboczy bez oznaczenia",
            "wynik wyglądający na zweryfikowany bez przejścia locków",
        ],
        severity="MEDIUM",
        audit_required=False,
    ),
]

LOCK_INDEX = {lock.id: lock for lock in LOCKS}


# ── Sprawdzenie stanu z pliku state ───────────────────────────────────────────

def check_locks_from_state(state: dict) -> list[dict]:
    """
    Sprawdź stan locków na podstawie pliku state.json.
    Zwraca listę statusów per lock.
    """
    results = []
    blokady_aktywne = state.get("blokady_aktywne", {})

    for lock in LOCKS:
        raw = blokady_aktywne.get(lock.id, {})
        unlocked = raw.get("unlocked", False)
        conditions_met = raw.get("conditions_met", [])
        audit_log = raw.get("audit_log", None)

        missing_conditions = [c for c in lock.unlock_conditions if c not in conditions_met]

        status = "ODBLOKOWANY ✅" if unlocked else "ZABLOKOWANY ❌"

        results.append({
            "id":                 lock.id,
            "name":               lock.name,
            "status":             status,
            "unlocked":           unlocked,
            "severity":           lock.severity,
            "conditions_met":     conditions_met,
            "missing_conditions": missing_conditions,
            "audit_present":      bool(audit_log) if lock.audit_required else None,
            "blocks":             lock.blocks,
        })

    return results


# ── Format raportu ────────────────────────────────────────────────────────────

def format_report(results: list[dict], verbose: bool = False) -> str:
    lines = [
        "",
        "╔══════════════════════════════════════════════════════╗",
        "║         DANACO LexAI Pro — LOCK STATUS REPORT        ║",
        "╚══════════════════════════════════════════════════════╝",
        "",
    ]

    critical_blocked = [r for r in results if not r["unlocked"] and r["severity"] == "CRITICAL"]
    high_blocked     = [r for r in results if not r["unlocked"] and r["severity"] == "HIGH"]
    unlocked_count   = sum(1 for r in results if r["unlocked"])

    lines.append(f"  Locków odblokowanych: {unlocked_count}/{len(results)}")
    lines.append(f"  CRITICAL zablokowanych: {len(critical_blocked)}")
    lines.append(f"  HIGH zablokowanych:     {len(high_blocked)}")
    lines.append("")

    if critical_blocked:
        lines.append("  ⛔ LOCKI KRYTYCZNE — BLOKUJĄ FINALNE OUTPUTY:")
        for r in critical_blocked:
            lines.append(f"     • {r['name']}")
            for mc in r["missing_conditions"]:
                lines.append(f"       – BRAK: {mc}")
        lines.append("")

    lines.append("  SZCZEGÓŁY WSZYSTKICH LOCKÓW:")
    lines.append("  " + "─" * 50)

    for r in results:
        sev_icon = "⛔" if r["severity"] == "CRITICAL" else ("⚠️ " if r["severity"] == "HIGH" else "ℹ️ ")
        lines.append(f"  {sev_icon} [{r['severity']}] {r['name']}")
        lines.append(f"     Status: {r['status']}")

        if not r["unlocked"] and r["missing_conditions"]:
            lines.append(f"     Brakujące warunki:")
            for mc in r["missing_conditions"]:
                lines.append(f"       – {mc}")

        if r["audit_present"] is False:
            lines.append(f"     ⚠️  Wymagany audit log — brak")

        if verbose:
            lines.append(f"     Blokuje: {', '.join(r['blocks'][:2])}" +
                         ("..." if len(r["blocks"]) > 2 else ""))

        lines.append("")

    return "\n".join(lines)


def format_report_all_locks() -> str:
    """Pełny raport definicji wszystkich locków — bez pliku state."""
    lines = [
        "",
        "╔══════════════════════════════════════════════════════╗",
        "║     DANACO LexAI Pro — LOCK SYSTEM DEFINITIONS       ║",
        "╚══════════════════════════════════════════════════════╝",
        f"  Łącznie locków: {len(LOCKS)}",
        "",
    ]
    for lock in LOCKS:
        sev_icon = "⛔" if lock.severity == "CRITICAL" else ("⚠️ " if lock.severity == "HIGH" else "ℹ️ ")
        lines.append(f"  {sev_icon} {lock.name}  [{lock.severity}]")
        lines.append(f"     {lock.description}")
        lines.append(f"     Warunki odblokowania ({len(lock.unlock_conditions)}):")
        for c in lock.unlock_conditions:
            lines.append(f"       ✓ {c}")
        lines.append(f"     Blokuje:")
        for b in lock.blocks:
            lines.append(f"       ✗ {b}")
        lines.append(f"     Audit wymagany: {'TAK' if lock.audit_required else 'NIE'}")
        lines.append("")
    return "\n".join(lines)


# ── Verify single lock ────────────────────────────────────────────────────────

def verify_lock(lock_id: str, state: dict) -> dict:
    if lock_id not in LOCK_INDEX:
        return {"error": f"Lock '{lock_id}' nie istnieje. Dostępne: {list(LOCK_INDEX.keys())}"}
    lock = LOCK_INDEX[lock_id]
    lock_state = state.get("blokady_aktywne", {}).get(lock_id, {})
    unlocked = lock_state.get("unlocked", False)
    conditions_met = lock_state.get("conditions_met", [])
    missing = [c for c in lock.unlock_conditions if c not in conditions_met]
    return {
        "lock_id":            lock_id,
        "name":               lock.name,
        "unlocked":           unlocked,
        "conditions_met":     conditions_met,
        "missing_conditions": missing,
        "blocks":             lock.blocks if not unlocked else [],
        "verdict":            "ODBLOKOWANY ✅" if unlocked else f"ZABLOKOWANY ❌ ({len(missing)} warunków brak)",
    }


# ── Entry point ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="DANACO — Lock Status Reporter")
    parser.add_argument("--mode", choices=["check", "report", "verify"], default="report",
                        help="check: sprawdź state.json | report: pełne definicje | verify: jeden lock")
    parser.add_argument("path", nargs="?", help="Plik state.json (dla check/verify)")
    parser.add_argument("--lock", default=None, help="ID locka do verify (np. FINAL_OPINION)")
    parser.add_argument("--verbose", action="store_true", help="Pełny opis blokad")
    parser.add_argument("--json", action="store_true", dest="as_json", help="Output JSON")
    args = parser.parse_args()

    if args.mode == "report":
        print(format_report_all_locks())
        sys.exit(0)

    if not args.path:
        print("BŁĄD: tryby check i verify wymagają pliku state.json")
        sys.exit(1)

    state = json.loads(Path(args.path).read_text(encoding="utf-8"))

    if args.mode == "check":
        results = check_locks_from_state(state)
        if args.as_json:
            print(json.dumps(results, ensure_ascii=False, indent=2))
        else:
            print(format_report(results, verbose=args.verbose))
        blocked_critical = any(not r["unlocked"] and r["severity"] == "CRITICAL" for r in results)
        sys.exit(1 if blocked_critical else 0)

    elif args.mode == "verify":
        if not args.lock:
            print("BŁĄD: podaj --lock ID (np. --lock FINAL_OPINION)")
            sys.exit(1)
        result = verify_lock(args.lock, state)
        if args.as_json:
            print(json.dumps(result, ensure_ascii=False, indent=2))
        else:
            print(f"\n  {result['name']}: {result['verdict']}")
            if result.get("missing_conditions"):
                for mc in result["missing_conditions"]:
                    print(f"    – BRAK: {mc}")
        sys.exit(0 if result.get("unlocked") else 1)
