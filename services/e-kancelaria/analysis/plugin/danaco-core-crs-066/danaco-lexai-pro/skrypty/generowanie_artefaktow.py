#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro — artifact_builder.py  [v8.2.1]
ARTIFACT OUTPUT MANDATORY — generator artefaktów konsolidacyjnych.

Generuje strukturalne wyjście dla MAPA_SPRAWY i KARTA_KONTROLNA.
Artefakty są dokumentami — nie odpowiedziami czatowymi.

Użycie:
    python skrypty/artifact_builder.py mapa    state.json register.json ledger.json
    python skrypty/artifact_builder.py karta   state.json register.json ledger.json
    python skrypty/artifact_builder.py check   state.json register.json ledger.json
    python skrypty/artifact_builder.py pack    state.json register.json     (PACK_PISMO preflight)
"""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path
from datetime import datetime

# ── Ładowanie danych ──────────────────────────────────────────────────────────

def load_json(path: str) -> dict:
    if not path or not Path(path).exists():
        return {}
    return json.loads(Path(path).read_text(encoding="utf-8"))

# ── PRE-PLEADING FULL CHECK ───────────────────────────────────────────────────

def run_lista_kontrolna(state: dict, register: dict, ledger: dict) -> dict:
    """Pełna checklista przed wejściem w TRYB_PISMO."""
    checks = {}
    args_list = register.get("argumenty", [])
    docs_list  = ledger.get("dokumenty", [])
    blokady_aktywne = state.get("blokady_aktywne", {})

    def lock_ok(lid: str) -> bool:
        return blokady_aktywne.get(lid, {}).get("unlocked", False)

    checks["rejestr_argumentow_kompletny"] = (
        len(args_list) > 0 and
        all(a.get("status") in ("aktywny", "odrzucony") for a in args_list)
    )
    checks["dokumenty_kompletny"] = (
        len(docs_list) > 0
    )
    checks["argumenty_do_pisma_po_reconstruction"] = not any(
        a.get("do_pisma") == "TAK" and a.get("reconstruction") == "wymagana"
        for a in args_list
    )
    checks["killer_discovery_wykonany"] = bool(state.get("killer_path"))
    checks["sciezki_wygrywajace_zakonczone"] = bool(state.get("sciezki_wygrywajace"))
    checks["rekomendacja_strategiczna_zatwierdzona"] = bool(state.get("teoria_wybrana"))
    checks["final_opinion_lock_odblokowany"] = lock_ok("FINAL_OPINION")
    checks["central_document_lock_odblokowany"] = lock_ok("CENTRAL_DOCUMENT")
    checks["brak_data_conflict"] = int(state.get("data_conflicts_count", 0)) <= 2
    checks["gate_0_przeszedl"] = bool(state.get("gate_0_passed"))
    checks["gate_1_przeszedl"] = bool(state.get("gate_1_passed"))
    checks["verified_output_contract"] = bool(state.get("verified_output_applied"))

    zalaczniki_brakujace = [
        d for d in docs_list
        if d.get("rola_w_pismie") == "załącznik" and d.get("status") == "brakujący"
    ]
    checks["zalaczniki_kompletne"] = len(zalaczniki_brakujace) == 0

    passed = sum(1 for v in checks.values() if v)
    total  = len(checks)

    return {
        "passed": passed,
        "total": total,
        "all_passed": passed == total,
        "checks": checks,
        "zalaczniki_brakujace": [d.get("nazwa", "?") for d in zalaczniki_brakujace],
    }


# ── MAPA SPRAWY ───────────────────────────────────────────────────────────────

def build_mapa_sprawy(state: dict, register: dict, ledger: dict) -> str:
    """Buduje MAPA_SPRAWY jako tekst z premium strukturą."""
    syg = state.get("sygnatura", "NIEUSTALONE")
    sad = state.get("sad_lub_organ", "NIEUSTALONE")
    strony = state.get("strony", "NIEUSTALONE")
    etap = state.get("etap", "NIEUSTALONE")
    cel = state.get("cel_procesowy", "NIEUSTALONE")
    rezim = state.get("rezim", "NIEUSTALONE")

    args_list = register.get("argumenty", [])
    docs_list  = ledger.get("dokumenty", [])

    args_glowne    = [a for a in args_list if a.get("funkcja") == "główny" and a.get("do_pisma") == "TAK"]
    args_killer    = [a for a in args_list if a.get("funkcja") == "killer"]
    args_wspierajace = [a for a in args_list if a.get("funkcja") == "wspierający" and a.get("do_pisma") == "TAK"]
    args_kontra    = [a for a in args_list if a.get("funkcja") in ("kontrujący", "neutralizujący")]

    docs_centralne = [d for d in docs_list if d.get("typ") == "główny"]
    docs_dowody    = [d for d in docs_list if d.get("typ") in ("dowód", "wspierający")]
    docs_zalaczniki = [d for d in docs_list if d.get("rola_w_pismie") == "załącznik"]
    docs_brakujace = [d for d in docs_list if d.get("status") == "brakujący"]

    winning = state.get("sciezki_wygrywajace", {})
    killer  = state.get("killer_path", {})
    decision = winning.get("decision", "NIEUSTALONE")
    path_prio = winning.get("path_priority", "—")

    lines = [
        "═" * 68,
        "  MAPA SPRAWY",
        f"  Danaco LexAI Pro v8.2.1 | Wygenerowano: {datetime.now().strftime('%Y-%m-%d %H:%M')}",
        "═" * 68,
        "",
        "────────────────────────────────────────────────────────────────────",
        "  1. NAGŁÓWEK SPRAWY",
        "────────────────────────────────────────────────────────────────────",
        f"  Sygnatura:      {syg}",
        f"  Sąd / Organ:    {sad}",
        f"  Strony:         {strony}",
        f"  Etap:           {etap}",
        f"  Reżim:          {rezim}",
        f"  Cel procesowy:  {cel}",
        "",
        "────────────────────────────────────────────────────────────────────",
        "  2. OŚ GŁÓWNA SPORU",
        "────────────────────────────────────────────────────────────────────",
        f"  {state.get('os_sporu', '[DO UZUPEŁNIENIA — jednozdaniowa teoria sprawy]')}",
        "",
        "────────────────────────────────────────────────────────────────────",
        "  3. DOKUMENTY CENTRALNE",
        "────────────────────────────────────────────────────────────────────",
    ]

    if docs_centralne:
        for d in docs_centralne:
            lock_st = "ODBLOKOWANY ✅" if d.get("doc_id") != "BRAK" else "ZABLOKOWANY ❌"
            lines.append(f"  • {d.get('dl_id','?')} | {d.get('nazwa','?')}")
            lines.append(f"    doc_id: {d.get('doc_id','BRAK')} | Status: {d.get('status','?')} | Lock: {lock_st}")
    else:
        lines.append("  [BRAK — zidentyfikuj dokument centralny]")

    lines += [
        "",
        "────────────────────────────────────────────────────────────────────",
        "  4. DOKUMENTY WSPIERAJĄCE I DOWODY",
        "────────────────────────────────────────────────────────────────────",
    ]
    if docs_dowody:
        for d in docs_dowody:
            lines.append(f"  • {d.get('dl_id','?')} | {d.get('nazwa','?')}")
            lines.append(f"    Typ: {d.get('typ','?')} | Status: {d.get('status','?')} | doc_id: {d.get('doc_id','BRAK')}")
    else:
        lines.append("  [BRAK]")

    lines += [
        "",
        "────────────────────────────────────────────────────────────────────",
        "  5. FAKTY GŁÓWNE (USTALONE)",
        "────────────────────────────────────────────────────────────────────",
    ]
    fakty_twarde = [a for a in args_list if a.get("sila") == "hard" and a.get("funkcja") == "główny"]
    if fakty_twarde:
        for i, a in enumerate(fakty_twarde, 1):
            lines.append(f"  {i}. {a.get('tresc','?')}")
            lines.append(f"     Dowód: doc_id={a.get('doc_id','BRAK')} | {a.get('ar_id','?')}")
    else:
        lines.append("  [DO UZUPEŁNIENIA z MASTER_ARGUMENT_REGISTER — fakty hard]")

    lines += [
        "",
        "────────────────────────────────────────────────────────────────────",
        "  6. FAKTY WSPIERAJĄCE",
        "────────────────────────────────────────────────────────────────────",
    ]
    fakty_mixed = [a for a in args_list if a.get("sila") in ("mixed", "narrative")]
    if fakty_mixed:
        for a in fakty_mixed[:8]:
            lines.append(f"  • [{a.get('ar_id','?')} | {a.get('sila','?')}] {a.get('tresc','?')[:80]}")
    else:
        lines.append("  [BRAK]")

    lines += [
        "",
        "────────────────────────────────────────────────────────────────────",
        "  7. TEZY PROCESOWE",
        "────────────────────────────────────────────────────────────────────",
    ]
    lines.append(f"  {state.get('tezy_procesowe', '[DO UZUPEŁNIENIA — tezy z podstawą prawną]')}")

    lines += [
        "",
        "────────────────────────────────────────────────────────────────────",
        "  8. ARGUMENTY GŁÓWNE",
        "────────────────────────────────────────────────────────────────────",
    ]
    if args_glowne:
        for a in args_glowne:
            lines.append(f"  {a.get('ar_id','?')} | Siła: {a.get('sila','?')} | Weryfikacja: {a.get('weryfikacja','?')}")
            lines.append(f"  {a.get('tresc','?')[:100]}")
            lines.append("")
    else:
        lines.append("  [DO UZUPEŁNIENIA]")

    lines += [
        "",
        "────────────────────────────────────────────────────────────────────",
        "  9. KONTRARGUMENTY PRZECIWNIKA I ODPOWIEDZI",
        "────────────────────────────────────────────────────────────────────",
    ]
    if args_kontra:
        for a in args_kontra:
            lines.append(f"  {a.get('ar_id','?')} | {a.get('tresc','?')[:100]}")
    else:
        lines.append("  [DO UZUPEŁNIENIA — dekonstrukcja stanowiska przeciwnika]")

    lines += [
        "",
        "────────────────────────────────────────────────────────────────────",
        "  10. KILLER PATHS",
        "────────────────────────────────────────────────────────────────────",
    ]
    if args_killer:
        for a in args_killer:
            lines.append(f"  {a.get('ar_id','?')} | PATH C — {a.get('tresc','?')[:100]}")
    if killer:
        lines.append(f"  Warstwa: {killer.get('killer_layer','?')} | Warunek: {killer.get('kill_condition','?')}")
        ver = "POTWIERDZONY ✅" if killer.get("kill_verified") else "WYMAGA WERYFIKACJI ⚠️"
        lines.append(f"  Weryfikacja: {ver} | Siła: {killer.get('kill_strength','?')}/10")
    if not args_killer and not killer:
        lines.append("  [BRAK — uruchom KILLER_DISCOVERY_ENGINE]")

    lines += [
        "",
        "────────────────────────────────────────────────────────────────────",
        "  11. RYZYKA",
        "────────────────────────────────────────────────────────────────────",
        f"  {state.get('ryzyka', '[DO UZUPEŁNIENIA — lista ryzyk z oceną poziomu i mitygacją]')}",
        "",
        "────────────────────────────────────────────────────────────────────",
        "  12. STRATEGIA REKOMENDOWANA",
        "────────────────────────────────────────────────────────────────────",
        f"  Linia dominująca: PATH {path_prio}",
        f"  Decyzja: {decision}",
        "",
        "────────────────────────────────────────────────────────────────────",
        "  13. BRAKI DO UZUPEŁNIENIA",
        "────────────────────────────────────────────────────────────────────",
    ]
    if docs_brakujace:
        for d in docs_brakujace:
            lines.append(f"  ❌ {d.get('dl_id','?')} | {d.get('nazwa','?')} | Rola: {d.get('rola_w_pismie','?')}")
    else:
        lines.append("  ✅ Brak brakujących dokumentów")

    lines += [
        "",
        "────────────────────────────────────────────────────────────────────",
        "  14. ZAŁĄCZNIKI PLANOWANE DO PISMA",
        "────────────────────────────────────────────────────────────────────",
    ]
    if docs_zalaczniki:
        for i, d in enumerate(docs_zalaczniki, 1):
            st_icon = "✅" if d.get("status") == "wgrany" else "❌"
            lines.append(f"  Zał. {i}: {st_icon} {d.get('nazwa','?')} | doc_id: {d.get('doc_id','BRAK')}")
    else:
        lines.append("  [BRAK załączników zaplanowanych]")

    lines += [
        "",
        "═" * 68,
        f"  Wygenerowano: {datetime.now().isoformat()}",
        "═" * 68,
        "",
    ]
    return "\n".join(lines)


# ── KARTA KONTROLNA ───────────────────────────────────────────────────────────

def build_karta_kontrolna(state: dict, register: dict, ledger: dict) -> str:
    """Buduje KARTA_KONTROLNA jako tekst z premium strukturą."""
    args_list = register.get("argumenty", [])
    docs_list  = ledger.get("dokumenty", [])
    blokady_aktywne = state.get("blokady_aktywne", {})

    def lock_icon(lid: str) -> str:
        return "✅" if blokady_aktywne.get(lid, {}).get("unlocked", False) else "❌"

    check = run_lista_kontrolna(state, register, ledger)

    lines = [
        "═" * 68,
        "  KARTA KONTROLNA",
        f"  Danaco LexAI Pro v8.2.1 | Wygenerowano: {datetime.now().strftime('%Y-%m-%d %H:%M')}",
        "═" * 68,
        "",
        "────────────────────────────────────────────────────────────────────",
        "  1. STATUS DOKUMENTÓW",
        "────────────────────────────────────────────────────────────────────",
        f"  {'DL-ID':<8} {'Nazwa':<40} {'Status':<12} {'Do pisma':<15}",
        "  " + "─" * 62,
    ]
    for d in docs_list[:20]:
        st = d.get("status", "?")
        rola = d.get("rola_w_pismie", "?")
        st_icon = {"wgrany": "✅", "brakujący": "❌", "referowany": "🔵", "planowany": "⚠️"}.get(st, "?")
        lines.append(f"  {d.get('dl_id','?'):<8} {d.get('nazwa','?')[:40]:<40} {st_icon} {st:<10} {rola}")
    if not docs_list:
        lines.append("  [BRAK DOKUMENTÓW — MASTER_DOCUMENT_LEDGER pusty]")

    lines += [
        "",
        "────────────────────────────────────────────────────────────────────",
        "  2. STATUS ARGUMENTÓW",
        "────────────────────────────────────────────────────────────────────",
        f"  {'AR-ID':<8} {'Siła':<14} {'Do pisma':<10} {'Reconstruction':<16} {'Weryfikacja'}",
        "  " + "─" * 62,
    ]
    for a in args_list[:20]:
        dp = a.get("do_pisma", "?")
        dp_icon = {"TAK": "✅", "NIE": "❌", "EWENTUALNE": "⚠️"}.get(dp, "?")
        rec = a.get("reconstruction", "?")
        rec_icon = {"wykonana": "✅", "wymagana": "⛔", "niepotrzebna": "—"}.get(rec, "?")
        lines.append(
            f"  {a.get('ar_id','?'):<8} {a.get('sila','?'):<14} {dp_icon} {dp:<8} "
            f"{rec_icon} {rec:<14} {a.get('weryfikacja','?')}"
        )
    if not args_list:
        lines.append("  [BRAK ARGUMENTÓW — MASTER_ARGUMENT_REGISTER pusty]")

    killer_args = [a for a in args_list if a.get("funkcja") == "killer"]
    killer_path = state.get("killer_path", {})
    kv = "POTWIERDZONY ✅" if killer_path.get("kill_verified") else "WYMAGA WERYFIKACJI ⚠️" if killer_path else "BRAK ❌"

    lines += [
        "",
        "────────────────────────────────────────────────────────────────────",
        "  3. STATUS KILLERÓW",
        "────────────────────────────────────────────────────────────────────",
        f"  PATH C (killer argument): {kv}",
    ]
    if killer_args:
        for a in killer_args:
            lines.append(f"  • {a.get('ar_id','?')} — {a.get('tresc','?')[:70]}")
    if killer_path:
        lines.append(f"  Warstwa: {killer_path.get('killer_layer','?')} | Siła: {killer_path.get('kill_strength','?')}/10")
        lines.append(f"  Warunek: {killer_path.get('kill_condition','?')[:60]}")

    lines += [
        "",
        "────────────────────────────────────────────────────────────────────",
        "  4. CHECKLIST LOCKÓW",
        "────────────────────────────────────────────────────────────────────",
        f"  {lock_icon('FINAL_OPINION')}   FINAL_OPINION_LOCK",
        f"  {lock_icon('CENTRAL_DOCUMENT')}   CENTRAL_DOCUMENT_LOCK",
        f"  {lock_icon('REANALYSIS_AUDIT')}   REANALYSIS_AUDIT",
        f"  {lock_icon('ARGUMENT_ALREADY_PRESENT')}   ARGUMENT_ALREADY_PRESENT_CHECK",
        f"  {lock_icon('SOURCE_OR_SILENCE')}   SOURCE OR SILENCE",
        f"  {lock_icon('NEGATIVE_CLAIM')}   NEGATIVE CLAIM PROTOCOL",
        f"  {lock_icon('CASE_LAW')}   LEX/CASE LAW VALIDATOR",
        f"  {lock_icon('VERIFIED_OUTPUT')}   VERIFIED OUTPUT CONTRACT",
        "",
        "────────────────────────────────────────────────────────────────────",
        "  5. STATUS KONSOLIDACJI",
        "────────────────────────────────────────────────────────────────────",
    ]

    for name, passed in check["checks"].items():
        icon = "✅" if passed else "❌"
        label = name.replace("_", " ").title()
        lines.append(f"  {icon}  {label}")

    lines += [
        "",
        "────────────────────────────────────────────────────────────────────",
        "  6. KONTROLA PRZED PISMEM",
        "────────────────────────────────────────────────────────────────────",
    ]

    if check["all_passed"]:
        lines += [
            "  ✅ GOTOWY DO TRYB_PISMO",
            "     Wszystkie warunki spełnione.",
        ]
    else:
        failed = [k for k, v in check["checks"].items() if not v]
        lines += [
            f"  ❌ NIEGOTOWY — {len(failed)} warunków niespełnionych:",
        ]
        for f in failed:
            lines.append(f"     • {f.replace('_', ' ')}")

    lines += [
        "",
        "═" * 68,
        f"  Wynik: {check['passed']}/{check['total']} warunków zaliczonych",
        f"  Wygenerowano: {datetime.now().isoformat()}",
        "═" * 68,
        "",
    ]
    return "\n".join(lines)


# ── CLI ───────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    p = argparse.ArgumentParser(description="Danaco — ARTIFACT BUILDER")
    p.add_argument("command", choices=["mapa", "karta", "check", "pack"],
                   help="Artefakt do wygenerowania")
    p.add_argument("state",    help="Plik state.json")
    p.add_argument("register", nargs="?", help="MASTER_ARGUMENT_REGISTER JSON")
    p.add_argument("ledger",   nargs="?", help="MASTER_DOCUMENT_LEDGER JSON")
    p.add_argument("--output", help="Plik wyjściowy (domyślnie: stdout)")
    args = p.parse_args()

    state    = load_json(args.state)
    register = load_json(args.register) if args.register else {}
    ledger   = load_json(args.ledger)   if args.ledger   else {}

    if args.command == "mapa":
        output = build_mapa_sprawy(state, register, ledger)
    elif args.command == "karta":
        output = build_karta_kontrolna(state, register, ledger)
    elif args.command == "check":
        result = run_lista_kontrolna(state, register, ledger)
        if args.output:
            Path(args.output).write_text(
                json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8"
            )
        else:
            print(json.dumps(result, ensure_ascii=False, indent=2))
        sys.exit(0 if result["all_passed"] else 1)
    elif args.command == "pack":
        result = run_lista_kontrolna(state, register, ledger)
        ready = result["all_passed"]
        print(f"\n  {'✅ PACK_PISMO MOŻLIWY' if ready else '❌ PACK_PISMO ZABLOKOWANY'}")
        if not ready:
            for k, v in result["checks"].items():
                if not v:
                    print(f"  ❌ {k.replace('_', ' ')}")
        sys.exit(0 if ready else 1)
    else:
        p.print_help()
        sys.exit(1)

    if args.output:
        Path(args.output).write_text(output, encoding="utf-8")
        print(f"\n  ✅ Wygenerowano: {args.output}\n")
    else:
        print(output)
