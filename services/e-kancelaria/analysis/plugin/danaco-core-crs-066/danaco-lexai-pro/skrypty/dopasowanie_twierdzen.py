#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — claim_fit.py  [PRO v3.0]
Walidator dopasowania roszczenia do sprawy (claim-fit) + detektor overstatement.

Sprawdza:
  - czy żądanie wynika z ustalonego materiału
  - czy środek procesowy jest adekwatny do stanu faktycznego
  - czy wnioski dowodowe wspierają dokładnie to co mają wspierać
  - czy argumentacja nie przeskakuje nad brakami (missing bridge)
  - zbyt kategoryczne twierdzenia przy słabym nośniku (overstatement)
  - agresja niepodparta materiałem
  - przerost zarzutu nad materiałem
  - nadinterpretacja dokumentu

Wejście: matryca argumentacyjna (JSON)
Wyjście: JSON z listą problemów claim-fit i overstatement

Użycie:
    python skrypty/claim_fit.py matryca.json
    python skrypty/claim_fit.py matryca.json --strict
    python skrypty/claim_fit.py matryca.json --report
"""
from __future__ import annotations
import argparse, json, re, sys
from pathlib import Path

# Markery zbyt kategorycznych twierdzeń przy słabym materiale
OVERSTATEMENT_MARKERS = [
    r'jednoznacznie wynika',
    r'bezspornie',
    r'nie ulega wątpliwości',
    r'jest oczywiste',
    r'bez żadnych wątpliwości',
    r'absolutnie',
    r'kategorycznie',
    r'w sposób nie budzący wątpliwości',
    r'co ewidentnie',
    r'wprost wskazuje',
]

# Markery brakującego mostu argumentacyjnego
MISSING_BRIDGE_MARKERS = [
    r'a zatem',        # wniosek bez poprzednika
    r'co dowodzi',     # bez wskazania co
    r'wynika z powyższego',
    r'jak wykazano',   # bez wskazania gdzie
    r'jak wskazano powyżej',
]


def load(path):
    if path and path != '-':
        return json.loads(Path(path).read_text(encoding='utf-8'))
    return json.load(sys.stdin)


def check_claim_fit(issues: list[dict]) -> list[dict]:
    """Sprawdź dopasowanie roszczenia do materiału dowodowego."""
    problems = []

    for issue in issues:
        iid      = issue.get('issue_id', '?')
        label    = issue.get('issue_label', '')
        strength = issue.get('processual_strength', 'weak')
        carriers = issue.get('carrier_types', [])
        actions  = issue.get('offensive_actions', [])
        lex      = issue.get('lex_support', [])
        material = issue.get('carrier_material', [])

        # 1. Żądanie bez nośnika — claim bez fit
        if actions and not carriers:
            problems.append({
                'issue_id':  iid,
                'type':      'CLAIM_WITHOUT_CARRIER',
                'severity':  'BLOCK',
                'message':   f"[{iid}] '{label}': żądanie procesowe bez żadnego nośnika argumentacyjnego",
                'fix':       'Wskaż carrier_types. Brak nośnika = brak podstawy roszczenia.',
            })

        # 2. Środek ofensywny oparty wyłącznie na własnym twierdzeniu
        if (actions and
            carriers == ['own_assertion'] and
            strength == 'weak'):
            problems.append({
                'issue_id':  iid,
                'type':      'WEAK_OFFENSIVE_CLAIM',
                'severity':  'WARN',
                'message':   f"[{iid}] '{label}': ofensywne żądanie oparte wyłącznie na own_assertion (weak)",
                'fix':       'Wzmocnij o direct_document lub correlation. Albo zmień na narrative.',
            })

        # 3. Hard/mixed bez materiału źródłowego
        if strength in ('hard', 'mixed') and not material:
            problems.append({
                'issue_id':  iid,
                'type':      'MISSING_BRIDGE',
                'severity':  'WARN',
                'message':   f"[{iid}] '{label}': siła {strength} bez wskazania carrier_material (brakujący most)",
                'fix':       'Wskaż konkretne dokumenty/fakty w carrier_material.',
            })

        # 4. Gate B: counterattack/hard bez orzecznictwa
        if strength in ('hard', 'counterattack') and not lex:
            problems.append({
                'issue_id':  iid,
                'type':      'MISSING_LEX_SUPPORT',
                'severity':  'WARN',
                'message':   f"[{iid}] '{label}': siła {strength} bez pokrycia orzeczniczego (Gate B niezaliczony)",
                'fix':       'Uzupełnij lex_support z LEX_SN/SA_ORZECZNICTWO.md + zdanie aplikacyjne.',
            })

        # 5. Środek bez skutku procesowego
        if actions:
            for action in actions:
                if len(action) < 20:  # zbyt krótki — prawdopodobnie ogólnik
                    problems.append({
                        'issue_id':  iid,
                        'type':      'VAGUE_ACTION',
                        'severity':  'WARN',
                        'message':   f"[{iid}] Zbyt ogólny offensive_action: '{action}'",
                        'fix':       'Skonkretyzuj: art. + ustawa + fakt + skutek.',
                    })

    return problems


def check_overstatement(issues: list[dict]) -> list[dict]:
    """Wykryj przesadne twierdzenia niepodparte materiałem."""
    problems = []

    for issue in issues:
        iid      = issue.get('issue_id', '?')
        label    = issue.get('issue_label', '')
        strength = issue.get('processual_strength', 'weak')
        carriers = issue.get('carrier_types', [])
        material = str(issue.get('carrier_material', [])).lower()
        legal    = (issue.get('legal_relevance') or '').lower()
        how_sell = str(issue.get('how_to_sell_it', [])).lower()

        text_to_check = f"{label} {legal} {how_sell} {material}".lower()

        # Sprawdź overstatement markers
        found_markers = []
        for marker in OVERSTATEMENT_MARKERS:
            if re.search(marker, text_to_check):
                found_markers.append(marker)

        if found_markers and strength in ('weak', 'narrative'):
            problems.append({
                'issue_id':  iid,
                'type':      'OVERSTATEMENT',
                'severity':  'WARN',
                'message':   f"[{iid}] '{label}': kategoryczne twierdzenia ('{found_markers[0]}') przy nośniku '{strength}'",
                'fix':       f"Siła nośnika '{strength}' nie uzasadnia kategoryczności. Złagodź lub wzmocnij nośnik.",
            })

        # Sprawdź brakujące mosty
        for marker in MISSING_BRIDGE_MARKERS:
            if re.search(marker, text_to_check):
                problems.append({
                    'issue_id':  iid,
                    'type':      'MISSING_BRIDGE_MARKER',
                    'severity':  'WARN',
                    'message':   f"[{iid}] Marker brakującego mostu: '{marker}' — argument może przeskakiwać",
                    'fix':       'Sprawdź czy wniosek ma pełną podstawę: fakt → dowód → norma → skutek.',
                })

        # Agresja bez materiału
        is_aggressive = any(k in label.lower() for k in ['bezspornie', 'ewidentnie', 'rażąco'])
        if is_aggressive and not any(c in carriers for c in ('direct_document', 'jurisprudential_pattern')):
            problems.append({
                'issue_id':  iid,
                'type':      'AGGRESSION_WITHOUT_MATERIAL',
                'severity':  'WARN',
                'message':   f"[{iid}] '{label}': agresywna fraza bez twardego dokumentu lub orzecznictwa",
                'fix':       'Agresja narracyjna wymaga mocnego nośnika. Dodaj direct_document lub orzecznictwo.',
            })

    return problems


def check_instrument_fit(issues: list[dict], state: dict = None) -> list[dict]:
    """Sprawdź dopasowanie środka procesowego do sprawy."""
    state    = state or {}
    problems = []
    cmd      = (state.get('operator_command') or '').lower()
    rezim    = (state.get('rezim') or '').lower()

    # Sprawdź mieszanie reżimów w żądaniach
    cywilne_markers = ['art. 233 kpc', 'kpc', 'art. 415 kc', 'k.c.', 'powód', 'pozwany']
    karne_markers   = ['art. 7 kpk', 'kpk', 'k.p.k.', 'oskarżony', 'prokurator']

    for issue in issues:
        mat_lower = str(issue.get('carrier_material', '')).lower()
        leg_lower = (issue.get('legal_relevance') or '').lower()
        combined  = f"{mat_lower} {leg_lower}"

        if rezim == 'cywilny':
            alien = [m for m in karne_markers if m in combined]
            if alien:
                problems.append({
                    'issue_id':  issue.get('issue_id', '?'),
                    'type':      'INSTRUMENT_MISMATCH',
                    'severity':  'BLOCK',
                    'message':   f"[{issue.get('issue_id')}] Terminologia karna w sprawie cywilnej: {alien[:2]}",
                    'fix':       'Gate 0: reżim cywilny zabrania używania terminologii k.p.k. w argumentacji.',
                })
        elif rezim == 'karny':
            alien = [m for m in cywilne_markers if m in combined]
            if alien:
                problems.append({
                    'issue_id':  issue.get('issue_id', '?'),
                    'type':      'INSTRUMENT_MISMATCH',
                    'severity':  'BLOCK',
                    'message':   f"[{issue.get('issue_id')}] Terminologia cywilna w sprawie karnej: {alien[:2]}",
                    'fix':       'Gate 0: reżim karny zabrania używania terminologii k.p.c. / k.c.',
                })

    return problems


def run_claim_fit(data: dict, state: dict = None, strict: bool = False) -> dict:
    issues   = data.get('issues', [])
    state    = state or {}

    cf_problems = check_claim_fit(issues)
    os_problems = check_overstatement(issues)
    if_problems = check_instrument_fit(issues, state)

    all_problems = cf_problems + os_problems + if_problems
    blockers     = [p for p in all_problems if p['severity'] == 'BLOCK']
    warnings     = [p for p in all_problems if p['severity'] == 'WARN']

    if strict:
        blockers = all_problems
        warnings = []

    return {
        'pass':             not blockers,
        'verdict':          'PRZESZŁO ✅' if not blockers else f'NIEZALICZONE ❌ ({len(blockers)} blokujących)',
        'problems':         all_problems,
        'blockers':         blockers,
        'warnings':         warnings,
        'counts': {
            'claim_fit':   len(cf_problems),
            'overstatement': len(os_problems),
            'instrument':  len(if_problems),
            'total':       len(all_problems),
            'blocking':    len(blockers),
        },
    }


def print_report(result: dict) -> None:
    print(f"\n{'='*58}")
    print(f"  CLAIM-FIT & OVERSTATEMENT CHECK  →  {result['verdict']}")
    print(f"  Claim-fit: {result['counts']['claim_fit']} | Overstatement: {result['counts']['overstatement']} | Instrument: {result['counts']['instrument']}")
    print(f"{'='*58}")
    if result['problems']:
        for p in result['problems']:
            icon = '❌' if p['severity'] == 'BLOCK' else '⚠️'
            print(f"\n  {icon} [{p['type']}] {p['message']}")
            print(f"     FIX: {p['fix']}")
    else:
        print("  Brak problemów claim-fit i overstatement.")
    print()


if __name__ == '__main__':
    p = argparse.ArgumentParser(description='DANACO — Claim-Fit + Overstatement validator')
    p.add_argument('path',    nargs='?', default=None, help='matryca.json lub - (stdin)')
    p.add_argument('--state', default=None, help='state.json (opcjonalnie)')
    p.add_argument('--strict', action='store_true', help='Ostrzeżenia jako błędy')
    p.add_argument('--report', action='store_true', help='Czytelny raport')
    args = p.parse_args()

    data  = load(args.path)
    state = json.loads(Path(args.state).read_text()) if args.state else {}
    result = run_claim_fit(data, state, strict=args.strict)

    if args.report:
        print_report(result)
    else:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    sys.exit(0 if result['pass'] else 1)
