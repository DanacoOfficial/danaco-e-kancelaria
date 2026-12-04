#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — merge_delta.py  [v8.2.1]
Fuzja dokumentów delta z istniejącym inwentarzem akt.

Wymusza DANACO wynikowość: śledzi wpływ ofensywny nowych dokumentów.
Nowe dokumenty bez pól wynikowościowych są ostrzegane — nie blokują fuzji.

Wejście: base.json (istniejący inwentarz), delta.json (nowe dokumenty)
Wyjście: JSON scalony z analizą wpływu ofensywnego nowych dokumentów.

Użycie:
    python skrypty/merge_delta.py base.json delta.json
    python skrypty/merge_delta.py base.json delta.json --strict
"""
from __future__ import annotations
import argparse, json, sys
from datetime import datetime
from pathlib import Path

WYNIKOWOSC_FIELDS = ['processual_potential', 'deconstruction_targets', 'offensive_use']


def load_json(path: str) -> dict:
    return json.loads(Path(path).read_text(encoding='utf-8'))


def assess_offensive_impact(new_docs: list[dict]) -> dict:
    """Ocen czy nowe dokumenty otwierają możliwości ofensywne."""
    impact = {
        'new_offensive_potential':    [],
        'new_deconstruction_targets': [],
        'new_offensive_use':          [],
        'offensive_impact_detected':  False,
        'high_impact_docs':           [],  # doc_id z WYSOKIM potencjałem
    }
    for doc in new_docs:
        pp = doc.get('processual_potential', [])
        dt = doc.get('deconstruction_targets', [])
        ou = doc.get('offensive_use', [])
        impact['new_offensive_potential'].extend(pp)
        impact['new_deconstruction_targets'].extend(dt)
        impact['new_offensive_use'].extend(ou)
        # Klasyfikuj jako wysoki wpływ jeśli > 1 pola wynikowościowe
        if sum(bool(x) for x in [pp, dt, ou]) >= 2:
            impact['high_impact_docs'].append(doc.get('doc_id', '?'))

    impact['offensive_impact_detected'] = any([
        impact['new_offensive_potential'],
        impact['new_deconstruction_targets'],
        impact['new_offensive_use'],
    ])
    return impact


def merge(base_data: dict, delta_data: dict, strict: bool = False) -> dict:
    docs    = {d['doc_id']: d for d in base_data.get('documents', [])}
    changes = []
    new_docs, updated_docs = [], []

    for doc in delta_data.get('documents', []):
        doc_id   = doc['doc_id']
        warnings = []

        # Sprawdź pola wynikowościowe
        for wf in WYNIKOWOSC_FIELDS:
            if not doc.get(wf):
                warnings.append(
                    f"[{doc_id}] brak '{wf}' — "
                    f"nowy dokument nie ma danych ofensywnych"
                )

        if doc_id in docs:
            docs[doc_id].update(doc)
            changes.append({'doc_id': doc_id, 'action': 'updated', 'warnings': warnings})
            updated_docs.append(doc)
        else:
            docs[doc_id] = doc
            changes.append({'doc_id': doc_id, 'action': 'added', 'warnings': warnings})
            new_docs.append(doc)

    # Analiza wpływu ofensywnego nowych dokumentów
    offensive_impact = assess_offensive_impact(new_docs)

    new_version = base_data.get('version', 1) + 1
    ts          = datetime.now().isoformat()

    merged                   = dict(base_data)
    merged['version']        = new_version
    merged['updated_at']     = ts
    merged['documents']      = list(sorted(docs.values(), key=lambda d: d['doc_id']))
    merged['delta_changes']  = changes
    merged['delta_stats']    = {
        'new_documents':     len(new_docs),
        'updated_documents': len(updated_docs),
        'total_after_merge': len(merged['documents']),
        'version_from':      base_data.get('version', 1),
        'version_to':        new_version,
        'timestamp':         ts,
    }
    merged['delta_offensive_impact'] = offensive_impact

    # Notatka do operatora
    if offensive_impact['offensive_impact_detected']:
        high = offensive_impact['high_impact_docs']
        merged['delta_note'] = (
            f"UWAGA: nowe dokumenty zawierają dane ofensywne "
            f"({len(new_docs)} nowych, wysoki wpływ: {high or 'brak'}) — "
            f"zaktualizuj matrycę argumentacyjną i PACK_PISMO przed sporządzeniem pisma."
        )
    else:
        missing = [c['doc_id'] for c in changes if c['warnings']]
        merged['delta_note'] = (
            f"Nowe dokumenty ({len(new_docs)}) bez danych ofensywnych"
            + (f" — dokumenty bez wynikowości: {missing}" if missing else '')
            + ". Sprawdź czy processual_potential / deconstruction_targets / offensive_use zostały wypełnione."
        )

    return merged


if __name__ == '__main__':
    p = argparse.ArgumentParser(description='DANACO — fuzja delta do inwentarza akt')
    p.add_argument('base',  help='Istniejący inwentarz (JSON)')
    p.add_argument('delta', help='Nowe dokumenty (JSON z kluczem documents)')
    p.add_argument('--strict', action='store_true',
                   help='Brak pól wynikowościowych w delta = błąd')
    args = p.parse_args()

    result = merge(load_json(args.base), load_json(args.delta), strict=args.strict)
    print(json.dumps(result, ensure_ascii=False, indent=2))
