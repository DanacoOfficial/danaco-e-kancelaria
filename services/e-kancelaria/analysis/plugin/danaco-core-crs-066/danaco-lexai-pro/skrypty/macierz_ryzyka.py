#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — risk_matrix.py  [PRO v3.0]
Formalny model ryzyka procesowego — LITIGATION_RISK_MATRIX.

Kategorie ryzyka:
  - dowodowe:          czy mamy dowody na kluczowe fakty
  - proceduralne:      terminy, właściwość, opłaty, forma
  - subsumpcyjne:      czy norma pasuje do faktów, czy jest orzecznictwo
  - wiarygodności:     spójność narracji strony
  - kontrnarracji:     siła stanowiska przeciwnika
  - niewykonalności:   czy żądanie jest egzekwowalne
  - kosztowe:          ryzyko przegrania + koszty

Wejście: matryca argumentacyjna (JSON z build_argument_matrix)
Wyjście: LITIGATION_RISK_MATRIX JSON + render tabeli ryzyka

Użycie:
    python skrypty/risk_matrix.py matryca.json
    python skrypty/risk_matrix.py matryca.json --render
"""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path

# Poziomy ryzyka
RISK_LEVELS = {
    'NISKIE':    {'score': 1, 'icon': '🟢', 'action': 'Brak działania wymaganego'},
    'SREDNIE':   {'score': 2, 'icon': '🟡', 'action': 'Monitoruj, przygotuj mitigację'},
    'WYSOKIE':   {'score': 3, 'icon': '🔴', 'action': 'Aktywna mitigacja WYMAGANA przed pismem'},
    'KRYTYCZNE': {'score': 4, 'icon': '⛔', 'action': 'BLOKUJE wejście w TRYB_PISMO'},
}


def load(path):
    if path and path != '-':
        return json.loads(Path(path).read_text(encoding='utf-8'))
    return json.load(sys.stdin)


def assess_evidentiary_risk(issues: list[dict]) -> dict:
    """Ryzyko dowodowe — czy mamy nośniki dla kluczowych faktów."""
    hard_count  = sum(1 for i in issues if i.get('processual_strength') == 'hard')
    weak_count  = sum(1 for i in issues if i.get('processual_strength') == 'weak')
    total       = len(issues)
    no_carrier  = sum(1 for i in issues if not i.get('carrier_types'))

    if no_carrier > 0 or (total > 0 and hard_count == 0):
        level = 'WYSOKIE'
    elif weak_count > total * 0.5:
        level = 'SREDNIE'
    else:
        level = 'NISKIE'

    items = []
    if no_carrier > 0:
        items.append(f"{no_carrier} zagadnień bez żadnego nośnika procesowego")
    if hard_count == 0 and total > 0:
        items.append("Brak zagadnień z twardym dowodem (direct_document)")
    if weak_count > 0:
        items.append(f"{weak_count} zagadnień słabych (weak) — wymagają wzmocnienia")

    return {
        'category':    'DOWODOWE',
        'level':       level,
        'score':       RISK_LEVELS[level]['score'],
        'icon':        RISK_LEVELS[level]['icon'],
        'description': f"hard: {hard_count}/{total} | weak: {weak_count} | brak nośnika: {no_carrier}",
        'items':       items,
        'mitigation':  'Uzupełnij carrier_types. Szukaj direct_document lub opponent_gap_exploited.',
        'action':      RISK_LEVELS[level]['action'],
    }


def assess_procedural_risk(issues: list[dict], state: dict = None) -> dict:
    """Ryzyko proceduralne — terminy, właściwość, forma."""
    state = state or {}
    items = []
    level = 'NISKIE'

    if state.get('deadline_hours') is not None and state.get('deadline_hours', 999) <= 48:
        items.append(f"Termin upływa za {state['deadline_hours']}h")
        level = 'KRYTYCZNE'
    if not state.get('gates_passed') or 1 not in state.get('gates_passed', []):
        items.append("Gate 1 (dopuszczalność) nie przeszedł — termin i właściwość niezbadane")
        level = 'WYSOKIE' if level != 'KRYTYCZNE' else level
    if not state.get('rezim'):
        items.append("Reżim procesowy nieokreślony")
        level = 'SREDNIE' if level not in ('WYSOKIE', 'KRYTYCZNE') else level

    return {
        'category':    'PROCEDURALNE',
        'level':       level,
        'score':       RISK_LEVELS[level]['score'],
        'icon':        RISK_LEVELS[level]['icon'],
        'description': f"Gate 1: {'✅' if state.get('gates_passed') and 1 in state.get('gates_passed',[]) else '❌'} | Reżim: {state.get('rezim','?')}",
        'items':       items,
        'mitigation':  'Oblicz termin. Zweryfikuj właściwość sądu. Skompletuj formalia.',
        'action':      RISK_LEVELS[level]['action'],
    }


def assess_subsumption_risk(issues: list[dict]) -> dict:
    """Ryzyko subsumpcyjne — pokrycie normami i orzecznictwem."""
    no_lex     = sum(1 for i in issues if not i.get('lex_support'))
    no_norm    = sum(1 for i in issues if not i.get('legal_relevance'))
    mixed_plus = sum(1 for i in issues if i.get('processual_strength') in ('hard', 'mixed', 'counterattack'))
    total      = len(issues)

    if total > 0 and no_lex == total:
        level = 'WYSOKIE'
    elif no_lex > total * 0.5:
        level = 'SREDNIE'
    else:
        level = 'NISKIE'

    items = []
    if no_lex > 0:
        items.append(f"{no_lex}/{total} zagadnień bez pokrycia orzeczniczego (lex_support puste)")
    if no_norm > 0:
        items.append(f"{no_norm}/{total} zagadnień bez legal_relevance (brak normy)")

    return {
        'category':    'SUBSUMPCYJNE',
        'level':       level,
        'score':       RISK_LEVELS[level]['score'],
        'icon':        RISK_LEVELS[level]['icon'],
        'description': f"Bez LEX: {no_lex}/{total} | Bez normy: {no_norm}/{total} | Pokryte: {mixed_plus}/{total}",
        'items':       items,
        'mitigation':  'Gate B: wypełnij lex_support z LEX_SN/SA_ORZECZNICTWO.md. Dodaj zdanie aplikacyjne.',
        'action':      RISK_LEVELS[level]['action'],
    }


def assess_credibility_risk(issues: list[dict]) -> dict:
    """Ryzyko wiarygodności — spójność narracji i deklarowanych faktów."""
    items = []
    level = 'NISKIE'

    no_deconstruction = sum(1 for i in issues if not i.get('deconstruction'))
    no_offensive      = sum(1 for i in issues if not i.get('offensive_actions'))
    weak_count        = sum(1 for i in issues if i.get('processual_strength') == 'weak')

    if no_deconstruction > len(issues) * 0.6:
        items.append(f"{no_deconstruction} zagadnień bez dekonstrukcji stanowiska przeciwnika")
        level = 'SREDNIE'
    if weak_count > len(issues) * 0.5:
        items.append(f"Ponad połowa zagadnień słabych — narracja może nie przekonywać sądu")
        level = 'WYSOKIE' if level != 'KRYTYCZNE' else level
    if no_offensive > len(issues) * 0.7:
        items.append("Brak postulatów ofensywnych — strategia wyłącznie defensywna")
        level = max(level, 'SREDNIE', key=lambda x: RISK_LEVELS[x]['score'])

    return {
        'category':    'WIARYGODNOŚCI',
        'level':       level,
        'score':       RISK_LEVELS[level]['score'],
        'icon':        RISK_LEVELS[level]['icon'],
        'description': f"Bez dekonstrukcji: {no_deconstruction} | Ofensywne: {len(issues)-no_offensive}/{len(issues)}",
        'items':       items,
        'mitigation':  'Uzupełnij deconstruction i offensive_actions. Przeprowadź Red Team QA.',
        'action':      RISK_LEVELS[level]['action'],
    }


def assess_counternarrative_risk(issues: list[dict]) -> dict:
    """Ryzyko kontrnarracji — siła stanowiska przeciwnika."""
    items = []
    level = 'NISKIE'

    has_weaknesses       = sum(1 for i in issues if i.get('weaknesses'))
    has_counterstory     = sum(1 for i in issues if i.get('opponent_counterstory'))
    no_how_to_sell_it    = sum(1 for i in issues if not i.get('how_to_sell_it'))
    total                = len(issues)

    if has_weaknesses > total * 0.5:
        items.append(f"{has_weaknesses}/{total} zagadnień z zaidentyfikowanymi słabościami")
        level = 'SREDNIE'
    if no_how_to_sell_it > total * 0.6:
        items.append(f"{no_how_to_sell_it} zagadnień bez strategii prezentacji (how_to_sell_it)")
        level = 'SREDNIE' if level == 'NISKIE' else level

    return {
        'category':    'KONTRNARRACJI',
        'level':       level,
        'score':       RISK_LEVELS[level]['score'],
        'icon':        RISK_LEVELS[level]['icon'],
        'description': f"Zagadnień ze słabościami: {has_weaknesses} | Bez strategii prez.: {no_how_to_sell_it}",
        'items':       items,
        'mitigation':  'Uzupełnij weaknesses + how_to_sell_it. Przygotuj odpowiedź na kontrzarzuty.',
        'action':      RISK_LEVELS[level]['action'],
    }


def assess_enforceability_risk(issues: list[dict], state: dict = None) -> dict:
    """Ryzyko niewykonalności żądania."""
    state = state or {}
    items = []
    level = 'NISKIE'

    if state.get('judgment_debtor_insolvent'):
        items.append("Dłużnik niewypłacalny — wykonalność wyroku wątpliwa")
        level = 'WYSOKIE'
    if state.get('requested_remedy_unavailable'):
        items.append("Żądany środek prawny niedostępny w tym postępowaniu")
        level = 'KRYTYCZNE'

    return {
        'category':    'NIEWYKONALNOŚCI',
        'level':       level,
        'score':       RISK_LEVELS[level]['score'],
        'icon':        RISK_LEVELS[level]['icon'],
        'description': 'Ocena egzekwowalności żądanego rozstrzygnięcia',
        'items':       items,
        'mitigation':  'Rozważ zabezpieczenie, wierzytelności lub inne środki egzekucji.',
        'action':      RISK_LEVELS[level]['action'],
    }


def assess_cost_risk(issues: list[dict], state: dict = None) -> dict:
    """Ryzyko kosztowe."""
    state = state or {}
    items = []
    level = 'NISKIE'

    weak_count = sum(1 for i in issues if i.get('processual_strength') == 'weak')
    total      = len(issues)
    wps        = state.get('wps')

    if weak_count > total * 0.5:
        items.append("Ponad połowa argumentów słabych — ryzyko przegrania i obciążenia kosztami")
        level = 'SREDNIE'
    if wps and wps > 200000:
        items.append(f"Wysokie WPS ({wps} zł) — opłata sądowa i ewentualne koszty znaczące")
        level = 'SREDNIE' if level == 'NISKIE' else level

    return {
        'category':    'KOSZTOWE',
        'level':       level,
        'score':       RISK_LEVELS[level]['score'],
        'icon':        RISK_LEVELS[level]['icon'],
        'description': f"WPS: {wps or 'nieznane'} | Słabe argumenty: {weak_count}/{total}",
        'items':       items,
        'mitigation':  'Rozważ wniosek o zwolnienie od kosztów. Oceń proporcjonalność roszczeń.',
        'action':      RISK_LEVELS[level]['action'],
    }


def build_risk_matrix(data: dict, state: dict = None) -> dict:
    issues  = data.get('issues', [])
    state   = state or {}

    categories = [
        assess_evidentiary_risk(issues),
        assess_procedural_risk(issues, state),
        assess_subsumption_risk(issues),
        assess_credibility_risk(issues),
        assess_counternarrative_risk(issues),
        assess_enforceability_risk(issues, state),
        assess_cost_risk(issues, state),
    ]

    overall_score = max(c['score'] for c in categories)
    overall_level = next(k for k, v in RISK_LEVELS.items() if v['score'] == overall_score)
    critical_cats = [c for c in categories if c['level'] in ('WYSOKIE', 'KRYTYCZNE')]

    return {
        'overall_risk_level':   overall_level,
        'overall_risk_score':   overall_score,
        'overall_icon':         RISK_LEVELS[overall_level]['icon'],
        'blocks_pleading_mode': any(c['level'] == 'KRYTYCZNE' for c in categories),
        'categories':           categories,
        'critical_categories':  [c['category'] for c in critical_cats],
        'summary':              f"Ryzyko ogólne: {RISK_LEVELS[overall_level]['icon']} {overall_level} | Kategorie krytyczne: {len(critical_cats)}",
        'pleading_clearance':   'ZABLOKOWANE' if any(c['level'] == 'KRYTYCZNE' for c in categories) else 'DOPUSZCZONE',
    }


def render_risk_table(matrix: dict) -> str:
    lines = [
        f"## LITIGATION RISK MATRIX",
        f"Ryzyko ogólne: {matrix['overall_icon']} **{matrix['overall_risk_level']}**  |  Pismo: {matrix['pleading_clearance']}",
        "",
        "| Kategoria | Poziom | Opis | Mitigacja |",
        "|-----------|--------|------|-----------|",
    ]
    for c in matrix['categories']:
        items_str = '; '.join(c['items'][:2])[:80] if c['items'] else '—'
        lines.append(f"| {c['category']} | {c['icon']} {c['level']} | {items_str} | {c['mitigation'][:60]} |")
    if matrix['critical_categories']:
        lines.append(f"\n⚠️ **Wymagana mitigacja przed TRYB_PISMO:** {', '.join(matrix['critical_categories'])}")
    return '\n'.join(lines)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description='DANACO — model ryzyka procesowego')
    p.add_argument('path',    nargs='?', default=None, help='matryca.json lub - (stdin)')
    p.add_argument('--state', default=None, help='state.json (opcjonalnie)')
    p.add_argument('--render', action='store_true', help='Renderuj tabelę Markdown')
    args = p.parse_args()

    data  = load(args.path)
    state = json.loads(Path(args.state).read_text()) if args.state else {}
    matrix = build_risk_matrix(data, state)

    if args.render:
        print(render_risk_table(matrix))
    else:
        print(json.dumps(matrix, ensure_ascii=False, indent=2))
    sys.exit(0 if not matrix['blocks_pleading_mode'] else 1)
