#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — build_inventory.py  [v8.2.1]
Normalizacja i walidacja inwentarza akt produkowanego przez LLM.

Architektura: LLM (Claude) analizuje akta i produkuje JSON z dokumentami.
Ten skrypt waliduje JSON, wymusza standardy DANACO i generuje tabele renderowalne.

Kluczowa zasada DANACO wynikowość:
  Mapa akt = baza AMUNICJI PROCESOWEJ — nie wykaz plików.
  Każdy dokument musi deklarować: processual_potential, deconstruction_targets, offensive_use.

Wejście:  JSON z kluczem 'documents' (lista dokumentów procesowych)
Wyjście:  JSON z walidacją, normalizacją, tabelami i zestawieniem ofensywnym.

Użycie:
    python skrypty/build_inventory.py inventory_input.json
    python skrypty/build_inventory.py inventory_input.json --strict
    python skrypty/build_inventory.py inventory_input.json --render coverage
"""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path

# ── Pola obowiązkowe ──────────────────────────────────────────────────────────
REQUIRED_FIELDS = [
    'doc_id', 'file_name_or_label', 'document_type', 'role_in_case',
    'source_pages_or_span', 'review_level', 'materiality',
]
# Pola wynikowościowe — wymagane przez DANACO, brak = ostrzeżenie (lub błąd w --strict)
WYNIKOWOSC_FIELDS = [
    'processual_potential',    # co można uderzyć z tego dokumentu
    'deconstruction_targets',  # twierdzenia przeciwnika/sądu do rozbicia
    'offensive_use',           # konkretne zarzuty/wnioski wynikające z dokumentu
]
VALID_REVIEW  = {'SKIM', 'DEEP'}
VALID_MAT     = {'core', 'background'}
# Role procesowe dokumentów strony przeciwnej / sądu — wymagają deconstruction
OPPONENT_ROLES = {
    'pismo_przeciwnika', 'wyrok', 'uzasadnienie', 'postanowienie',
    'opinia', 'decyzja', 'postanowienie_organu',
}


def load(path):
    if path and path != '-':
        return json.loads(Path(path).read_text(encoding='utf-8'))
    return json.load(sys.stdin)


# ── Walidacja jednego dokumentu ───────────────────────────────────────────────

def validate_doc(doc: dict, strict: bool = False) -> tuple[list[str], list[str]]:
    errors, warnings = [], []
    doc_id = doc.get('doc_id', 'UNKNOWN')

    # Pola obowiązkowe
    for key in REQUIRED_FIELDS:
        if not doc.get(key):
            errors.append(f"[{doc_id}] brak pola '{key}'")

    # Walidacja enum
    if doc.get('review_level') and doc['review_level'] not in VALID_REVIEW:
        errors.append(f"[{doc_id}] review_level musi być SKIM lub DEEP, jest: '{doc['review_level']}'")
    if doc.get('materiality') and doc['materiality'] not in VALID_MAT:
        errors.append(f"[{doc_id}] materiality musi być 'core' lub 'background', jest: '{doc['materiality']}'")

    # Reguła: rdzeń akt → obowiązkowo DEEP
    if doc.get('materiality') == 'core' and doc.get('review_level') == 'SKIM':
        errors.append(f"[{doc_id}] dokument rdzeniowy (core) musi być DEEP — SKIM niedopuszczalne")

    # Pola wynikowościowe
    for wf in WYNIKOWOSC_FIELDS:
        if not doc.get(wf):
            msg = (
                f"[{doc_id}] brak '{wf}' — mapa akt jest niekompletna "
                f"jako baza amunicji procesowej"
            )
            if strict:
                errors.append(msg)
            else:
                warnings.append(msg)

    # Dokumenty strony przeciwnej / sądu → obowiązkowa dekonstrukcja
    if doc.get('role_in_case') in OPPONENT_ROLES and not doc.get('deconstruction_targets'):
        msg = (
            f"[{doc_id}] dokument '{doc.get('role_in_case')}' bez 'deconstruction_targets' — "
            f"wymagana dekonstrukcja stanowiska"
        )
        if strict:
            errors.append(msg)
        else:
            warnings.append(msg)

    return errors, warnings


# ── Normalizacja dokumentu ────────────────────────────────────────────────────

def normalize_doc(doc: dict) -> dict:
    return {
        'doc_id':               doc.get('doc_id', ''),
        'file_name_or_label':   doc.get('file_name_or_label', ''),
        'date':                 doc.get('date', 'NIEUSTALONE'),
        'document_type':        doc.get('document_type', ''),
        'role_in_case':         doc.get('role_in_case', ''),
        'source_pages_or_span': doc.get('source_pages_or_span', ''),
        'review_level':         doc.get('review_level', ''),
        'materiality':          doc.get('materiality', ''),
        # ── Treść analityczna ──
        'core_facts':           doc.get('core_facts', []),
        'core_assertions':      doc.get('core_assertions', []),
        'opponent_use_risk':    doc.get('opponent_use_risk', []),
        'gaps_or_conflicts':    doc.get('gaps_or_conflicts', []),
        'key_quotes':           doc.get('key_quotes', []),
        # ── Pola wynikowościowe ──
        'processual_potential':   doc.get('processual_potential', []),
        'deconstruction_targets': doc.get('deconstruction_targets', []),
        'offensive_use':          doc.get('offensive_use', []),
        'notes':                  doc.get('notes', []),
    }


# ── Rendery tabel ─────────────────────────────────────────────────────────────

def _row(cells: list) -> str:
    return '| ' + ' | '.join(str(c) for c in cells) + ' |'


def render_mapa(docs: list[dict]) -> str:
    lines = [
        _row(['ID', 'Nazwa/Opis', 'Data', 'Typ', 'Strony', 'Review', 'Status', 'Kluczowe fakty']),
        _row(['---'] * 8),
    ]
    for d in docs:
        payload = '; '.join((d['core_facts'][:1] + d['core_assertions'][:1]))[:150]
        lines.append(_row([
            d['doc_id'], d['file_name_or_label'][:55], d['date'],
            d['document_type'][:25], d['source_pages_or_span'],
            d['review_level'], d['materiality'], payload,
        ]))
    return '\n'.join(lines)


def render_karta(docs: list[dict]) -> str:
    lines = [_row(['ID', 'Nazwa', 'Data', 'Status', 'Luki / Konflikty']), _row(['---'] * 5)]
    for d in docs:
        status = 'rdzeń' if d['materiality'] == 'core' else 'tło'
        uwagi  = '; '.join(d['gaps_or_conflicts'][:2])[:140]
        lines.append(_row([d['doc_id'], d['file_name_or_label'][:55], d['date'], status, uwagi]))
    return '\n'.join(lines)


def render_coverage(docs: list[dict]) -> str:
    lines = [
        _row(['ID', 'Coverage', 'Wydobycie', 'Potencjał ofensywny']),
        _row(['---'] * 4),
    ]
    for d in docs:
        payload   = '; '.join((d['core_facts'] + d['core_assertions'])[:2])[:120]
        coverage  = f"{d['review_level']} / {'rdzeń' if d['materiality'] == 'core' else 'tło'}"
        offensive = '; '.join(d['processual_potential'][:2])[:120] if d['processual_potential'] else '⚠ BRAK'
        lines.append(_row([d['doc_id'], coverage, payload, offensive]))
    return '\n'.join(lines)


def render_offensive(docs: list[dict]) -> str:
    lines = ['## ZESTAWIENIE POTENCJAŁU OFENSYWNEGO\n']
    any_found = False
    for d in docs:
        entries = []
        if d['processual_potential']:
            entries.append('**Potencjał:** ' + '; '.join(d['processual_potential']))
        if d['deconstruction_targets']:
            entries.append('**Dekonstrukcja:** ' + '; '.join(d['deconstruction_targets']))
        if d['offensive_use']:
            entries.append('**Zarzuty/Wnioski:** ' + '; '.join(d['offensive_use']))
        if entries:
            any_found = True
            lines.append(f"### [{d['doc_id']}] {d['file_name_or_label']}")
            lines.extend(entries)
            lines.append('')
    if not any_found:
        lines.append(
            '⚠ BRAK DANYCH OFENSYWNYCH — uzupełnij pola processual_potential, '
            'deconstruction_targets, offensive_use dla każdego dokumentu.'
        )
    return '\n'.join(lines)


def render_key_quotes(docs: list[dict]) -> str:
    """Zbiorczy rejestr cytatów procesowych ze wszystkich dokumentów."""
    lines = ['## REJESTR CYTATÓW PROCESOWYCH\n']
    any_found = False
    for d in docs:
        quotes = d.get('key_quotes', [])
        if quotes:
            any_found = True
            lines.append(f"### [{d['doc_id']}] {d['file_name_or_label']}")
            for q in quotes:
                lines.append(f'> {q}')
            lines.append('')
    if not any_found:
        lines.append('Brak cytatów procesowych — uzupełnij pole key_quotes w dokumentach.')
    return '\n'.join(lines)


# ── Główna funkcja ────────────────────────────────────────────────────────────

def build(data: dict, strict: bool = False) -> dict:
    docs_raw = data.get('documents', [])
    if not docs_raw:
        return {
            'naglowek_sprawy': data.get('naglowek_sprawy', {}),
            'documents':   [],
            'summary':     {},
            'errors':      ['BŁĄD: inwentarz nie zawiera dokumentów'],
            'warnings':    [],
            'render':      {},
        }

    all_errors, all_warnings = [], []
    seen, normalized = set(), []

    for doc in docs_raw:
        doc_id = doc.get('doc_id')
        if doc_id in seen:
            all_errors.append(f"BŁĄD: duplikat doc_id={doc_id}")
        seen.add(doc_id)
        errs, warns = validate_doc(doc, strict=strict)
        all_errors.extend(errs)
        all_warnings.extend(warns)
        normalized.append(normalize_doc(doc))

    # Sprawdzenie wynikowości globalnej
    n_potential     = sum(1 for d in normalized if d['processual_potential'])
    n_deconstruct   = sum(1 for d in normalized if d['deconstruction_targets'])
    n_offensive_use = sum(1 for d in normalized if d['offensive_use'])

    if n_potential == 0 and normalized:
        all_errors.append(
            'BŁĄD WYNIKOWOŚCI: żaden dokument nie ma processual_potential — '
            'mapa akt nie spełnia standardu DANACO (baza amunicji procesowej)'
        )

    return {
        'naglowek_sprawy': data.get('naglowek_sprawy', {}),
        'documents':   normalized,
        'summary': {
            'total_documents':                len(normalized),
            'core_documents':                 sum(1 for d in normalized if d['materiality'] == 'core'),
            'background_documents':           sum(1 for d in normalized if d['materiality'] == 'background'),
            'deep_reviews':                   sum(1 for d in normalized if d['review_level'] == 'DEEP'),
            'skim_reviews':                   sum(1 for d in normalized if d['review_level'] == 'SKIM'),
            'docs_with_processual_potential': n_potential,
            'docs_with_deconstruction':       n_deconstruct,
            'docs_with_offensive_use':        n_offensive_use,
            'wynikowosc_coverage_pct':        round(n_potential / len(normalized) * 100) if normalized else 0,
        },
        'errors':   all_errors,
        'warnings': all_warnings,
        'render': {
            'mapa_akt_table':    render_mapa(normalized),
            'karta_teczki':      render_karta(normalized),
            'coverage_table':    render_coverage(normalized),
            'offensive_summary': render_offensive(normalized),
            'key_quotes':        render_key_quotes(normalized),
        },
    }


if __name__ == '__main__':
    p = argparse.ArgumentParser(description='DANACO — budowa i walidacja inwentarza akt')
    p.add_argument('path', nargs='?', default=None, help='inventory.json lub - (stdin)')
    p.add_argument('--strict', action='store_true',
                   help='Tryb rygorystyczny: brak pól wynikowościowych = błąd (nie ostrzeżenie)')
    p.add_argument('--render', choices=['mapa', 'karta', 'coverage', 'offensive', 'quotes'],
                   help='Wypisz tylko wybrany render (tekst Markdown)')
    args = p.parse_args()

    data   = load(args.path)
    result = build(data, strict=args.strict)

    if args.render:
        key_map = {
            'mapa':     'mapa_akt_table',
            'karta':    'karta_teczki',
            'coverage': 'coverage_table',
            'offensive': 'offensive_summary',
            'quotes':   'key_quotes',
        }
        print(result['render'].get(key_map[args.render], ''))
    else:
        print(json.dumps(result, ensure_ascii=False, indent=2))
