#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — build_argument_matrix.py  [v8.2.1]
Normalizacja i walidacja matrycy argumentacyjnej + PVP 2.0.

LLM (Claude) produkuje matrycę — ten skrypt ją waliduje, normalizuje,
sortuje po sile procesowej i wymusza DANACO wynikowość.

Typy nośników argumentacyjnych (carrier_types):
    direct_document        — fakt wprost z dokumentu
    own_assertion          — twierdzenie własne strony (przy TRYB_ZAUFANY_OPERATOR: ON)
    opponent_assertion     — twierdzenie przeciwnika (do dekonstrukcji)
    correlation            — korelacja okoliczności
    gap                    — luka dowodowa po stronie przeciwnika
    life_logic             — logika życiowa / plausybilność faktyczna
    jurisprudential_pattern — wzorzec orzeczniczy z LEX_PDF
    opponent_gap_exploited — aktywnie eksploatowana luka przeciwnika
    formal_error_opponent  — błąd formalny/prawny w stanowisku przeciwnika
    internal_contradiction — wewnętrzna sprzeczność dokumentów przeciwnika

Siła procesowa (processual_strength):
    hard         — dokument + norma + pełna subsumpcja
    mixed        — dokument + korelacja lub luka
    narrative    — korelacja/logika bez bezpośredniego dokumentu
    counterattack — błąd/luka/sprzeczność po stronie przeciwnika
    weak         — twierdzenie bez dokumentu i bez normy

Użycie:
    python skrypty/build_argument_matrix.py matrix_input.json
    python skrypty/build_argument_matrix.py matrix_input.json --strict
    python skrypty/build_argument_matrix.py matrix_input.json --render pvp
"""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path

# ── Stałe systemu ─────────────────────────────────────────────────────────────
ALLOWED_CARRIERS = {
    'direct_document', 'own_assertion', 'opponent_assertion',
    'correlation', 'gap', 'life_logic', 'jurisprudential_pattern',
    'opponent_gap_exploited', 'formal_error_opponent', 'internal_contradiction',
}
STRENGTH_ORDER = {
    'hard': 5, 'mixed': 4, 'counterattack': 4, 'narrative': 3, 'weak': 1,
}
STRENGTH_LABELS = {
    'hard':         '💪 HARD — pełny most procesowy',
    'mixed':        '🔶 MIXED — dokument + korelacja/luka',
    'counterattack': '⚔️  COUNTERATTACK — eksploatacja błędu przeciwnika',
    'narrative':    '📖 NARRATIVE — logika/korelacja',
    'weak':         '⚠️  WEAK — wymaga wzmocnienia',
}


def load(path):
    if path and path != '-':
        return json.loads(Path(path).read_text(encoding='utf-8'))
    return json.load(sys.stdin)


def infer_strength(carriers: list[str]) -> str:
    """Inferuj siłę procesową z typów nośników."""
    s = set(carriers)
    # Nośniki ofensywne automatycznie podnoszą ocenę
    if 'formal_error_opponent' in s or 'internal_contradiction' in s:
        return 'counterattack'
    if 'opponent_gap_exploited' in s:
        return 'counterattack'
    if 'direct_document' in s and ('correlation' in s or 'gap' in s):
        return 'mixed'
    if 'direct_document' in s and 'jurisprudential_pattern' in s:
        return 'mixed'
    if 'direct_document' in s:
        return 'hard'
    if 'gap' in s:
        return 'counterattack'
    if s & {'own_assertion', 'correlation', 'life_logic', 'jurisprudential_pattern'}:
        return 'narrative'
    return 'weak'


def infer_status(strength: str, weaknesses: list) -> str:
    if strength == 'hard' and not weaknesses:
        return 'TAK_PELNE'
    if strength in {'hard', 'mixed', 'narrative', 'counterattack'}:
        return 'TAK_CZESCIOWE'
    return 'NIE'


def validate_issue(item: dict, strict: bool = False) -> list[str]:
    """Waliduj zagadnienie — wymuszaj wynikowość DANACO."""
    warnings = []
    iid = item.get('issue_id', 'UNKNOWN')

    if not item.get('deconstruction'):
        msg = (f"[{iid}] brak 'deconstruction' — "
               f"każde zagadnienie wymaga analizy słabości stanowiska przeciwnika")
        warnings.append(msg)

    if not item.get('offensive_actions'):
        msg = (f"[{iid}] brak 'offensive_actions' — "
               f"każde zagadnienie musi prowadzić do konkretnego zarzutu lub wniosku")
        warnings.append(msg)

    if not item.get('how_to_sell_it'):
        warnings.append(f"[{iid}] brak 'how_to_sell_it' — brak strategii prezentacji argumentu")

    if not item.get('lex_support'):
        warnings.append(
            f"[{iid}] brak 'lex_support' — Gate B: każdy argument wymaga pokrycia orzeczniczego z LEX_PDF"
        )

    return warnings


def normalize_issue(item: dict) -> dict:
    carriers  = item.get('carrier_types', [])
    strength  = item.get('processual_strength') or infer_strength(carriers)
    weaknesses = item.get('weaknesses', [])
    return {
        'issue_id':             item.get('issue_id', ''),
        'issue_label':          item.get('issue_label', ''),
        'legal_relevance':      item.get('legal_relevance', ''),
        'carrier_types':        carriers,
        'carrier_material':     item.get('carrier_material', []),
        'supporting_items':     item.get('supporting_items', []),
        'weaknesses':           weaknesses,
        'opponent_counterstory': item.get('opponent_counterstory', []),
        'processual_strength':  strength,
        'strength_label':       STRENGTH_LABELS.get(strength, strength),
        'status':               item.get('status') or infer_status(strength, weaknesses),
        # ── Pola wynikowościowe ──────────────────────────────────────────────
        'deconstruction':       item.get('deconstruction', {}),
        'offensive_actions':    item.get('offensive_actions', []),
        'how_to_sell_it':       item.get('how_to_sell_it', []),
        'lex_support':          item.get('lex_support', []),
    }


# ── Rendery ───────────────────────────────────────────────────────────────────

def _row(cells: list) -> str:
    return '| ' + ' | '.join(str(c) for c in cells) + ' |'


def render_pvp(issues: list[dict]) -> str:
    lines = [
        '## PVP 2.0 — PROTOKÓŁ WERYFIKACJI PRZESŁANEK\n',
        _row(['ID', 'Zagadnienie', 'Siła', 'Status', 'Działanie ofensywne']),
        _row(['---'] * 5),
    ]
    for i in issues:
        actions = '; '.join(i['offensive_actions'][:2])[:100] if i['offensive_actions'] else '⚠ BRAK'
        lines.append(_row([
            i['issue_id'], i['issue_label'][:60],
            i['processual_strength'], i['status'], actions,
        ]))
    return '\n'.join(lines)


def render_offensive_matrix(issues: list[dict]) -> str:
    lines = ['## MATRYCA AMUNICJI OFENSYWNEJ\n']
    offensive = [i for i in issues if i['processual_strength'] in {'hard', 'mixed', 'counterattack'}]
    if not offensive:
        return '\n'.join(lines + ['⚠ Brak zagadnień ofensywnych — strategia wyłącznie defensywna.'])
    for i in offensive:
        lines.append(f"### [{i['issue_id']}] {i['issue_label']} — {i['strength_label']}")
        if i['deconstruction']:
            lines.append(f"**Dekonstrukcja:** {json.dumps(i['deconstruction'], ensure_ascii=False)[:200]}")
        if i['offensive_actions']:
            lines.append(f"**Zarzuty/Wnioski:** " + '; '.join(i['offensive_actions']))
        if i['how_to_sell_it']:
            lines.append(f"**Jak sprzedać:** " + '; '.join(i['how_to_sell_it']))
        if i['lex_support']:
            lines.append(f"**Podstawa LEX:** " + '; '.join(str(x) for x in i['lex_support'][:2]))
        lines.append('')
    return '\n'.join(lines)


def render_strategy_abc(issues: list[dict]) -> str:
    """Szkielet Strategii A/B/C wynikający z matrycy."""
    hard     = [i for i in issues if i['processual_strength'] == 'hard']
    mixed    = [i for i in issues if i['processual_strength'] == 'mixed']
    counter  = [i for i in issues if i['processual_strength'] == 'counterattack']
    narrative = [i for i in issues if i['processual_strength'] == 'narrative']

    lines = ['## STRATEGIA A/B/C — SZKIELET\n']
    lines.append('### Wariant A — OFENSYWNY (maksymalne roszczenia + kontrataki)')
    for i in hard + counter:
        lines.append(f"  • [{i['issue_id']}] {i['issue_label']}")
    if not hard + counter:
        lines.append('  ⚠ Brak twardych/kontratakujących zagadnień — wariant A osłabiony')

    lines.append('\n### Wariant B — DEFENSYWNO-KONSOLIDACYJNY (kluczowe fakty + normy)')
    for i in mixed + narrative[:2]:
        lines.append(f"  • [{i['issue_id']}] {i['issue_label']}")

    lines.append('\n### Wariant C — INCYDENTALNY (dodatkowe fronty procesowe)')
    lines.append('  • [Do uzupełnienia przez operatora: zażalenia, zabezpieczenia, postępowania równoległe]')
    return '\n'.join(lines)


# ── Główna funkcja ────────────────────────────────────────────────────────────

def build(data: dict, strict: bool = False) -> dict:
    raw_issues = data.get('issues', [])
    errors, all_warnings = [], []

    if not raw_issues:
        return {
            'issues': [], 'errors': ['BŁĄD: matryca nie zawiera zagadnień / wpisów PVP'],
            'warnings': [], 'summary': {}, 'render': {},
        }

    issues = []
    for item in raw_issues:
        # Walidacja carrier_types
        carriers = item.get('carrier_types', [])
        bad = [c for c in carriers if c not in ALLOWED_CARRIERS]
        if bad:
            errors.append(f"{item.get('issue_id','?')}: nieznane carrier_types: {bad}")

        warns = validate_issue(item, strict=strict)
        if strict:
            errors.extend(warns)
        else:
            all_warnings.extend(warns)

        issues.append(normalize_issue(item))

    # Sortuj po sile procesowej (malejąco)
    issues.sort(key=lambda x: STRENGTH_ORDER.get(x['processual_strength'], 0), reverse=True)

    # Globalna ocena ofensywności
    offensive_strengths = {'counterattack', 'hard', 'mixed'}
    has_offensive = any(i['processual_strength'] in offensive_strengths for i in issues)
    if not has_offensive and issues:
        msg = (
            'OSTRZEŻENIE: brak zagadnień ofensywnych (hard/mixed/counterattack) — '
            'strategia jest wyłącznie defensywna; wymagane sformułowanie wariantu ofensywnego'
        )
        if strict:
            errors.append(msg)
        else:
            all_warnings.append(msg)

    summary = {
        'total_issues':               len(issues),
        'hard':                       sum(1 for i in issues if i['processual_strength'] == 'hard'),
        'mixed':                      sum(1 for i in issues if i['processual_strength'] == 'mixed'),
        'counterattack':              sum(1 for i in issues if i['processual_strength'] == 'counterattack'),
        'narrative':                  sum(1 for i in issues if i['processual_strength'] == 'narrative'),
        'weak':                       sum(1 for i in issues if i['processual_strength'] == 'weak'),
        'tak_pelne':                  sum(1 for i in issues if i['status'] == 'TAK_PELNE'),
        'tak_czesciowe':              sum(1 for i in issues if i['status'] == 'TAK_CZESCIOWE'),
        'nie':                        sum(1 for i in issues if i['status'] == 'NIE'),
        'with_offensive_actions':     sum(1 for i in issues if i['offensive_actions']),
        'with_deconstruction':        sum(1 for i in issues if i['deconstruction']),
        'with_lex_support':           sum(1 for i in issues if i['lex_support']),
        'offensive_posture':          'AKTYWNA' if has_offensive else 'DEFENSYWNA',
    }

    return {
        'issues':   issues,
        'errors':   errors,
        'warnings': all_warnings,
        'summary':  summary,
        'render': {
            'pvp_table':        render_pvp(issues),
            'offensive_matrix': render_offensive_matrix(issues),
            'strategy_abc':     render_strategy_abc(issues),
        },
    }


if __name__ == '__main__':
    p = argparse.ArgumentParser(description='DANACO — budowa i walidacja matrycy argumentacyjnej')
    p.add_argument('path', nargs='?', default=None, help='matrix_input.json lub - (stdin)')
    p.add_argument('--strict', action='store_true',
                   help='Brak pól wynikowościowych = błąd')
    p.add_argument('--render', choices=['pvp', 'offensive', 'strategy'],
                   help='Wypisz tylko wybrany render')
    args = p.parse_args()

    data   = load(args.path)
    result = build(data, strict=args.strict)

    if args.render:
        key = {'pvp': 'pvp_table', 'offensive': 'offensive_matrix', 'strategy': 'strategy_abc'}
        print(result['render'].get(key[args.render], ''))
    else:
        print(json.dumps(result, ensure_ascii=False, indent=2))
