#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — pack_auditor.py  [PRO v3.0]
Audytor paczki sprawy — audit trail, contradiction registry, traceability chain.

Funkcje:
  - audit_trail:         rejestr co zakwalifikowano, co odrzucono, jakie kontrole przeszły
  - contradiction_registry: rejestr konfliktów faktów, dat, wersji, dokument–twierdzenie
  - traceability_chain:  per argument — skąd pochodzi, jaka norma, jaki skutek
  - confidence_labels:   etykietowanie pewności per element

Wejście: matryca argumentacyjna + inwentarz akt
Wyjście: JSON z audit trail, contradiction registry i traceability

Użycie:
    python skrypty/pack_auditor.py --matrix matryca.json --inventory inwentarz.json
    python skrypty/pack_auditor.py --matrix matryca.json --render audit
    python skrypty/pack_auditor.py --matrix matryca.json --render contradictions
"""
from __future__ import annotations
import argparse, json, re, sys
from datetime import datetime
from pathlib import Path

# ── Confidence labels ─────────────────────────────────────────────────────────
CONFIDENCE_LABELS = {
    'confirmed_document_fact': 'Fakt potwierdzony dokumentem — najwyższa pewność',
    'own_side_assertion':      'Twierdzenie strony bez dokumentu — TRYB_ZAUFANY_OPERATOR',
    'opponent_assertion':      'Twierdzenie przeciwnika — może być użyte przeciwko niemu',
    'correlated_inference':    'Wniosek z korelacji okoliczności — wymaga uzupełnienia',
    'unresolved_conflict':     'Nierozwiązany konflikt — wymaga rozstrzygnięcia przed pismem',
    'missing_support':         'Brak nośnika — nie może wejść do pisma bez wzmocnienia',
    'procedural_risk':         'Ryzyko proceduralne — Gate 1 wymagany',
}


def load(path):
    if path and path != '-':
        return json.loads(Path(path).read_text(encoding='utf-8'))
    return json.load(sys.stdin)


# ── Audit Trail ────────────────────────────────────────────────────────────────
def build_audit_trail(matrix: dict, inventory: dict = None, state: dict = None) -> dict:
    """Zbuduj audit trail sesji analitycznej."""
    inventory = inventory or {}
    state     = state     or {}
    issues    = matrix.get('issues', [])
    docs      = inventory.get('documents', [])
    ts        = datetime.now().isoformat()

    # Co zakwalifikowano
    qualified = [
        {'issue_id': i.get('issue_id'), 'label': i.get('issue_label'),
         'strength': i.get('processual_strength'), 'status': i.get('status')}
        for i in issues if i.get('processual_strength') not in ('weak', None)
    ]

    # Co odrzucono / słabe
    rejected = [
        {'issue_id': i.get('issue_id'), 'label': i.get('issue_label'),
         'strength': i.get('processual_strength'), 'reason': 'weak — wymaga wzmocnienia'}
        for i in issues if i.get('processual_strength') == 'weak'
    ]

    # Jakie kontrole przeszły
    gates_passed = state.get('gates_passed', [])
    gates_status = {
        'gate_0_rezim':      0 in gates_passed,
        'gate_1_admiss':     1 in gates_passed,
        'gate_2_evidence':   2 in gates_passed,
        'gate_3_law':        3 in gates_passed,
        'gate_4_narrative':  4 in gates_passed,
    }

    # Zidentyfikowane ryzyka
    risks_detected = []
    if not any(i.get('lex_support') for i in issues):
        risks_detected.append({'type': 'BRAK_ORZECZNICTWA', 'severity': 'HIGH'})
    if any(i.get('processual_strength') == 'weak' for i in issues):
        risks_detected.append({'type': 'SLABE_NOŚNIKI', 'severity': 'MEDIUM'})
    if any(doc.get('gaps_or_conflicts') for doc in docs):
        risks_detected.append({'type': 'LUKI_W_AKTACH', 'severity': 'MEDIUM'})

    return {
        'timestamp':       ts,
        'session_summary': f"Issues: {len(issues)} | Docs: {len(docs)} | Gates: {sum(gates_status.values())}/5",
        'qualified':       qualified,
        'rejected':        rejected,
        'gates_status':    gates_status,
        'risks_detected':  risks_detected,
        'approval_needed': [
            item for item in [
                'TEORIA_SPRAWY' if not state.get('teoria_wybrana') else None,
                'PETITUM'       if not state.get('petitum_approved') else None,
                'GATE_1'        if 1 not in gates_passed else None,
            ] if item
        ],
    }


# ── Contradiction Registry ─────────────────────────────────────────────────────
def build_contradiction_registry(inventory: dict, matrix: dict = None) -> dict:
    """Zbuduj rejestr sprzeczności i konfliktów."""
    docs    = inventory.get('documents', [])
    issues  = (matrix or {}).get('issues', [])
    registry = []

    # 1. Konflikty faktów/dat z gaps_or_conflicts w dokumentach
    for doc in docs:
        gaps = doc.get('gaps_or_conflicts', [])
        for gap in gaps:
            registry.append({
                'id':        f"CONFL_{doc.get('doc_id')}_{len(registry)+1:03d}",
                'type':      'DOKUMENT_LUKA_SPRZECZNOSC',
                'source_doc': doc.get('doc_id'),
                'doc_name':  doc.get('file_name_or_label', '?'),
                'description': gap,
                'severity':  'MEDIUM',
                'resolved':  False,
                'resolution': None,
            })

    # 2. Sprzeczności między twierdzeniami przeciwnika w matrycy
    for issue in issues:
        deconstr = issue.get('deconstruction', {})
        if isinstance(deconstr, dict):
            sprzecz = deconstr.get('sprzecznosc') or deconstr.get('sprzecznosci')
            if sprzecz:
                registry.append({
                    'id':        f"CONFL_ISSUE_{issue.get('issue_id')}",
                    'type':      'SPRZECZNOSC_STANOWISK',
                    'source_doc': issue.get('issue_id'),
                    'doc_name':  issue.get('issue_label', '?'),
                    'description': str(sprzecz)[:200],
                    'severity':  'HIGH',
                    'resolved':  False,
                    'resolution': None,
                })

    # 3. Internal contradictions z carrier_types
    for issue in issues:
        if 'internal_contradiction' in (issue.get('carrier_types') or []):
            registry.append({
                'id':        f"CONFL_INT_{issue.get('issue_id')}",
                'type':      'WEWNETRZNA_SPRZECZNOSC_PRZECIWNIKA',
                'source_doc': issue.get('issue_id'),
                'doc_name':  issue.get('issue_label', '?'),
                'description': f"Wewnętrzna sprzeczność zidentyfikowana w: {issue.get('carrier_material', '?')}",
                'severity':  'HIGH',  # To jest atut procesowy
                'resolved':  True,    # Już jest eksploatowane
                'resolution': 'Eksploatowane jako offensive_action',
            })

    unresolved = [r for r in registry if not r['resolved']]
    high_count = sum(1 for r in registry if r['severity'] == 'HIGH' and not r['resolved'])

    return {
        'total':        len(registry),
        'unresolved':   len(unresolved),
        'high_severity_unresolved': high_count,
        'registry':     registry,
        'summary':      f"Sprzeczności: {len(registry)} | Nierozwiązanych: {len(unresolved)} | Krytycznych: {high_count}",
        'blocks_pleading': high_count > 0 and any(not r['resolved'] and r['severity'] == 'HIGH' for r in registry if r['type'] != 'WEWNETRZNA_SPRZECZNOSC_PRZECIWNIKA'),
    }


# ── Confidence Labeling ────────────────────────────────────────────────────────
def build_confidence_labels(matrix: dict, inventory: dict = None) -> dict:
    """Przypisz confidence labels do elementów analizy."""
    inventory = inventory or {}
    issues    = matrix.get('issues', [])
    docs      = inventory.get('documents', [])
    labeled   = []

    for issue in issues:
        carriers = issue.get('carrier_types', [])
        strength = issue.get('processual_strength', 'weak')

        # Ustal confidence label
        if 'direct_document' in carriers and 'jurisprudential_pattern' in carriers:
            label = 'confirmed_document_fact'
        elif 'direct_document' in carriers:
            label = 'confirmed_document_fact'
        elif 'formal_error_opponent' in carriers or 'internal_contradiction' in carriers:
            label = 'confirmed_document_fact'  # błąd formalny = potwierdzony
        elif 'own_assertion' in carriers and not any(c in carriers for c in ('direct_document', 'correlation')):
            label = 'own_side_assertion'
        elif 'correlation' in carriers or 'life_logic' in carriers:
            label = 'correlated_inference'
        elif 'gap' in carriers or 'opponent_gap_exploited' in carriers:
            label = 'correlated_inference'
        elif strength == 'weak' and not carriers:
            label = 'missing_support'
        else:
            label = 'correlated_inference'

        # Sprawdź czy nie ma unresolved_conflict
        if issue.get('weaknesses') and strength == 'weak':
            label = 'unresolved_conflict'

        labeled.append({
            'issue_id':          issue.get('issue_id'),
            'issue_label':       issue.get('issue_label', ''),
            'confidence_label':  label,
            'description':       CONFIDENCE_LABELS.get(label, label),
            'processual_strength': strength,
        })

    # Confidence dla dokumentów
    doc_labels = []
    for doc in docs:
        if doc.get('review_level') == 'DEEP' and doc.get('processual_potential'):
            conf = 'confirmed_document_fact'
        elif doc.get('review_level') == 'SKIM':
            conf = 'correlated_inference'
        elif not doc.get('processual_potential'):
            conf = 'missing_support'
        else:
            conf = 'correlated_inference'
        doc_labels.append({
            'doc_id':           doc.get('doc_id'),
            'confidence_label': conf,
            'description':      CONFIDENCE_LABELS.get(conf, conf),
        })

    return {
        'issues':    labeled,
        'documents': doc_labels,
        'summary': {
            'confirmed':    sum(1 for l in labeled if l['confidence_label'] == 'confirmed_document_fact'),
            'own_assertion': sum(1 for l in labeled if l['confidence_label'] == 'own_side_assertion'),
            'inferred':     sum(1 for l in labeled if l['confidence_label'] == 'correlated_inference'),
            'missing':      sum(1 for l in labeled if l['confidence_label'] == 'missing_support'),
            'conflicted':   sum(1 for l in labeled if l['confidence_label'] == 'unresolved_conflict'),
        },
    }


# ── Traceability Chain ─────────────────────────────────────────────────────────
def build_traceability(matrix: dict) -> dict:
    """Zbuduj traceability chain per argument."""
    issues = matrix.get('issues', [])
    chains = []

    for issue in issues:
        chain = {
            'issue_id':     issue.get('issue_id'),
            'issue_label':  issue.get('issue_label', ''),
            'origin': {
                'carrier_types':    issue.get('carrier_types', []),
                'carrier_material': issue.get('carrier_material', []),
                'source_docs':      issue.get('supporting_items', []),
            },
            'legal_basis': {
                'norm':             issue.get('legal_relevance', ''),
                'lex_support':      issue.get('lex_support', []),
                'gate_b_satisfied': bool(issue.get('lex_support')),
            },
            'processual_outcome': {
                'strength':          issue.get('processual_strength', 'weak'),
                'status':            issue.get('status', '?'),
                'offensive_actions': issue.get('offensive_actions', []),
                'deconstruction':    bool(issue.get('deconstruction')),
            },
            'trace_complete': all([
                issue.get('carrier_types'),
                issue.get('legal_relevance'),
                issue.get('offensive_actions'),
            ]),
        }
        chains.append(chain)

    complete = sum(1 for c in chains if c['trace_complete'])
    return {
        'chains':   chains,
        'complete': complete,
        'total':    len(chains),
        'coverage': f"{complete}/{len(chains)} łańcuchów kompletnych",
    }


# ── Render ─────────────────────────────────────────────────────────────────────
def render_audit(audit: dict) -> str:
    lines = ['## AUDIT TRAIL', f"_{audit['timestamp']}_", '', audit['session_summary'], '']
    lines.append(f"### Zakwalifikowane ({len(audit['qualified'])})")
    for q in audit['qualified'][:10]:
        lines.append(f"  ✅ [{q['issue_id']}] {q['label']} — {q['strength']}")
    lines.append(f"\n### Odrzucone/Słabe ({len(audit['rejected'])})")
    for r in audit['rejected'][:5]:
        lines.append(f"  ⚠️ [{r['issue_id']}] {r['label']} — {r['reason']}")
    lines.append('\n### Kontrole')
    for gate, passed in audit['gates_status'].items():
        lines.append(f"  {'✅' if passed else '❌'} {gate}")
    if audit['approval_needed']:
        lines.append(f"\n### Wymagane potwierdzenia: {', '.join(audit['approval_needed'])}")
    return '\n'.join(lines)


def render_contradictions(reg: dict) -> str:
    lines = [
        f"## CONTRADICTION REGISTRY",
        f"{reg['summary']}",
        '',
        "| ID | Typ | Opis | Dotkliwość | Status |",
        "|----|-----|------|-----------|--------|",
    ]
    for r in reg['registry'][:20]:
        status = '✅ Rozwiązana' if r['resolved'] else '❌ Nierozwiązana'
        lines.append(f"| {r['id']} | {r['type']} | {r['description'][:60]} | {r['severity']} | {status} |")
    return '\n'.join(lines)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description='DANACO — Audit Trail + Contradiction Registry + Traceability')
    p.add_argument('--matrix',    default=None, help='matryca.json')
    p.add_argument('--inventory', default=None, help='inwentarz.json (opcjonalnie)')
    p.add_argument('--state',     default=None, help='state.json (opcjonalnie)')
    p.add_argument('--render',    choices=['audit', 'contradictions', 'confidence', 'traceability'],
                   help='Renderuj wybrany artefakt')
    args = p.parse_args()

    matrix    = load(args.matrix)    if args.matrix    else {'issues': []}
    inventory = load(args.inventory) if args.inventory else {}
    state     = json.loads(Path(args.state).read_text()) if args.state else {}

    if args.render == 'audit':
        audit = build_audit_trail(matrix, inventory, state)
        print(render_audit(audit))
    elif args.render == 'contradictions':
        reg = build_contradiction_registry(inventory, matrix)
        print(render_contradictions(reg))
    elif args.render == 'confidence':
        conf = build_confidence_labels(matrix, inventory)
        for item in conf['issues']:
            print(f"[{item['confidence_label']}] {item['issue_id']}: {item['issue_label']}")
    elif args.render == 'traceability':
        trace = build_traceability(matrix)
        print(f"Traceability: {trace['coverage']}")
        for c in trace['chains']:
            ok = '✅' if c['trace_complete'] else '❌'
            print(f"  {ok} [{c['issue_id']}] {c['issue_label'][:60]}")
    else:
        result = {
            'audit_trail':          build_audit_trail(matrix, inventory, state),
            'contradiction_registry': build_contradiction_registry(inventory, matrix),
            'confidence_labels':    build_confidence_labels(matrix, inventory),
            'traceability':         build_traceability(matrix),
        }
        print(json.dumps(result, ensure_ascii=False, indent=2))
