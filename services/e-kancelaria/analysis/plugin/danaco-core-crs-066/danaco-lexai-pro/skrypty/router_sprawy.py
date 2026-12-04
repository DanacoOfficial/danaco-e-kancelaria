#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — router_sprawy.py  [v8.2.1]
ROUTER STANU z hierarchią konfliktów, Lock System, EMERGENCY i rollback.

Wersja v8.2.1 dodaje:
- Sprawdzenie stanu Lock System (CRITICAL locki blokują TRYB_PISMO)
- Tryb EMERGENCY_LOCK_VIOLATION gdy lock CRITICAL jest naruszony
- Routing do KILLER_DISCOVERY gdy analiza zakończona ale killer nieznany
- Routing PISMO wymaga argumenty_wzmocnione i blokady_aktywne clear

Użycie:
    python skrypty/router_sprawy.py state.json
    python skrypty/router_sprawy.py state.json --pretty
    python skrypty/router_sprawy.py - < state.json          # stdin
    echo '{"mapa_sprawy_wersja": false}' | python skrypty/router_sprawy.py -
"""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path

# ── Słowa kluczowe trybu ──────────────────────────────────────────────────────
PLEADING_KW   = ['tryb pismo','przygotuj pismo','napisz pismo','sporządź pismo',
                 'pozew','apelacj','zażalen','zazalen','sprzeciw',
                 'odpowiedź na pozew','odwołanie','skarga','wniosek do sądu','kasacj']
STRATEGY_KW   = ['strateg','analiz','pvp','pack_pismo','jakie mam szanse',
                 'jak wygrać','co zarzucić','jak uderzyć','plan procesowy',
                 'wariant','teoria sprawy','killer','ścieżki wygrywające']
OFFENSIVE_KW  = ['co mogę zarzucić','jak uderzyć','słabe punkty','błędy',
                 'sprzeczności','brakujące dowody','roszczenie wzajemne',
                 'środki uboczne','zabezpieczenie','dekonstrukcj','luk','ofensyw']
INTAKE_KW     = ['opisz sprawę','mam sprawę','sytuacja','co mi grozi',
                 'czy mam szanse','intake']
EMERGENCY_KW  = ['termin','pilne','jutro','dziś','dzisiaj','natychmiast',
                 'ostatnia chwila','deadline','ratuj','pismo osłonowe']
KILLER_KW     = ['killer','argument dominujący','oś wygrywająca',
                 'jak wygrać szybko','błąd formalny','nieważność','uchylenie']

# ── Następne kroki per tryb ───────────────────────────────────────────────────
NEXT_STEPS = {
    'TRYB_PISMO':            '→ pleading_compiler.py | quality_gate pleading-preflight | pleading_lint | lex_validator | KANWA',
    'INTAKE':                '→ intake-forensic.md: 10 kubłów wywiadu | Case Header | wstępna teoria | killer_potential',
    'BOOTSTRAP':             '→ build_inventory → quality_gate inventory → KILLER_DISCOVERY → WINNING_PATHS → LITIGATION_DECISION',
    'DELTA':                 '→ merge_delta → quality_gate inventory → aktualizuj KILLER i WINNING_PATHS jeśli wpływ istotny',
    'ANALIZA_STRATEGIA':     '→ pvp-and-narrative-engine | KILLER_DISCOVERY_ENGINE (7 warstw) | WINNING_PATHS | LITIGATION_DECISION → PACK_PISMO',
    'KILLER_DISCOVERY':      '→ pvp-and-narrative-engine.md §KILLER_DISCOVERY_ENGINE | killer_discovery_schema.md | sciezki_wygrywajace_schema.md',
    'RECONSTRUCTION':        '→ reconstruction-engine.md | per słabość: ścieżka 1–10 | architektura warstw 1/2/3 | PACK_PISMO',
    'PROCEDURAL_EMERGENCY':  '→ TRYB AWARYJNY: pismo osłonowe z dostępnego materiału | locki nadal aktywne | uzupełnić po terminie',
    'LOCK_RESOLUTION':       '→ walidator_blokad.py --mode check state.json | odblokuj wymagane locki | powtórz analizę',
}

# ── Typy błędów z eskalacją ───────────────────────────────────────────────────
ERROR_TYPES = {
    'MISSING_DATA':            {'severity': 'WARN',  'escalation': 'oznacz NIEUSTALONA [BLOKUJĄCE] | kontynuuj'},
    'DATA_CONFLICT':           {'severity': 'BLOCK', 'escalation': 'warianty A/B + pytanie rozstrzygające do operatora'},
    'PROCEDURAL_ERROR':        {'severity': 'BLOCK', 'escalation': 'Gate 1 → szukaj alternatywnych instrumentów'},
    'SUBSUMPTION_UNCERTAIN':   {'severity': 'WARN',  'escalation': 'Gate B: LEX_SN + LEX_SA → próg orzeczniczy'},
    'MISSING_CARRIER':         {'severity': 'BLOCK', 'escalation': 'Red Team QA → reconstruction-engine.md ścieżka 1–10'},
    'DEADLINE_RISK':           {'severity': 'CRIT',  'escalation': 'PROCEDURAL_EMERGENCY → locki nadal aktywne'},
    'INSTRUMENT_MISMATCH':     {'severity': 'BLOCK', 'escalation': 'Gate 1 → właściwy środek procesowy'},
    'LOCK_VIOLATION_CRITICAL': {'severity': 'CRIT',  'escalation': 'cofnij output | odblokuj lock | powtórz analizę'},
    'LOCK_VIOLATION_HIGH':     {'severity': 'BLOCK', 'escalation': 'wykonaj procedurę odblokowania locka'},
}


def load(path: str) -> dict:
    if path and path != '-':
        return json.loads(Path(path).read_text(encoding='utf-8'))
    return json.load(sys.stdin)


def check_lock_system(state: dict) -> tuple[list, list]:
    """Sprawdź stan Lock System. Zwraca (critical_blocked, high_blocked)."""
    CRITICAL_LOCKS = {'FINAL_OPINION', 'CENTRAL_DOCUMENT', 'REANALYSIS_AUDIT'}
    HIGH_LOCKS = {'ARGUMENT_ALREADY_PRESENT', 'SOURCE_LOCK', 'SOURCE_OR_SILENCE',
                  'NEGATIVE_CLAIM', 'PUBLIC_VERIFICATION', 'CASE_LAW', 'VERIFIED_OUTPUT'}

    blokady_aktywne = state.get('blokady_aktywne', {})
    critical_blocked, high_blocked = [], []

    for lock_id in CRITICAL_LOCKS:
        ls = blokady_aktywne.get(lock_id, {})
        if not ls.get('unlocked', False):
            critical_blocked.append(lock_id)

    for lock_id in HIGH_LOCKS:
        ls = blokady_aktywne.get(lock_id, {})
        if not ls.get('unlocked', False):
            high_blocked.append(lock_id)

    return critical_blocked, high_blocked


def analyze_conflicts(state: dict) -> list:
    conflicts = []
    cmd        = (state.get('operator_command') or '').lower()
    has_mapa   = bool(state.get('mapa_sprawy_wersja'))
    pack       = bool(state.get('material_do_pisma_istnieje'))
    teoria     = bool(state.get('teoria_wybrana'))
    reconstr   = bool(state.get('argumenty_wzmocnione'))
    hours      = state.get('deadline_hours')
    data_c     = int(state.get('data_conflicts_count') or 0)
    miss_docs  = int(state.get('missing_critical_docs') or 0)
    wants_p    = any(k in cmd for k in PLEADING_KW)
    is_emerg   = any(k in cmd for k in EMERGENCY_KW) or (hours is not None and hours <= 24)
    wants_k    = any(k in cmd for k in KILLER_KW)
    rms        = state.get('risk_matrix_status', 'NIEOCENIONE')

    # Sprawdzenie Lock System
    critical_blocked, high_blocked = check_lock_system(state)

    # Priorytet 0 — EMERGENCY
    if is_emerg:
        conflicts.append({
            'priority': 0,
            'type': 'DEADLINE_RISK',
            'severity': 'CRIT',
            'message': f"Termin procesowy krytyczny{f' — {hours}h' if hours else ''}",
            'action': 'Aktywuj PROCEDURAL_EMERGENCY. Pismo osłonowe z dostępnego materiału. Locki nadal aktywne.',
            'blocks_mode': None,
        })

    # Priorytet 1 — CRITICAL locki dla TRYB_PISMO
    if wants_p and critical_blocked:
        conflicts.append({
            'priority': 1,
            'type': 'LOCK_VIOLATION_CRITICAL',
            'severity': 'CRIT',
            'message': f"TRYB_PISMO zablokowany — CRITICAL locki aktywne: {', '.join(critical_blocked)}",
            'action': f"Odblokuj: {' → '.join(critical_blocked)}. Użyj walidator_blokad.py --mode check state.json",
            'blocks_mode': 'TRYB_PISMO',
        })

    # Priorytet 2 — PACK_PISMO wymagany
    if wants_p and not pack:
        conflicts.append({
            'priority': 2,
            'type': 'MISSING_CARRIER',
            'severity': 'BLOCK',
            'message': 'PACK_PISMO nie istnieje — pismo z pamięci zakazane',
            'action': 'Wykonaj ANALIZA_STRATEGIA → KILLER_DISCOVERY → WINNING_PATHS → RECONSTRUCTION → PACK_PISMO',
            'blocks_mode': 'TRYB_PISMO',
        })

    # Priorytet 3 — RECONSTRUCTION wymagany
    if wants_p and pack and not reconstr:
        conflicts.append({
            'priority': 3,
            'type': 'MISSING_CARRIER',
            'severity': 'BLOCK',
            'message': 'RECONSTRUCTION ENGINE nie przeszedł — słabości nie zostały transformowane',
            'action': 'Uruchom reconstruction-engine.md | per słabość: ścieżka 1–10 | ustaw argumenty_wzmocnione: true',
            'blocks_mode': 'TRYB_PISMO',
        })

    # Priorytet 4 — teoria sprawy
    if wants_p and not teoria:
        conflicts.append({
            'priority': 4,
            'type': 'MISSING_DATA',
            'severity': 'WARN',
            'message': 'Teoria sprawy nie wybrana / nie zatwierdzona przez operatora',
            'action': 'Przedstaw LITIGATION_DECISION_ENGINE — operator zatwierdza. Ustaw teoria_wybrana: true.',
            'blocks_mode': 'TRYB_PISMO',
        })

    # Priorytet 5 — konflikty danych twardych
    if data_c > 2:
        conflicts.append({
            'priority': 5,
            'type': 'DATA_CONFLICT',
            'severity': 'BLOCK',
            'message': f'{data_c} nierozwiązanych konfliktów danych twardych',
            'action': 'Rozwiąż konflikty: warianty A/B + pytanie rozstrzygające. data_conflicts_count > 2 blokuje TRYB_PISMO.',
            'blocks_mode': 'TRYB_PISMO',
        })

    # Priorytet 6 — brak akt przy żądaniu pisma
    if wants_p and not has_mapa:
        conflicts.append({
            'priority': 6,
            'type': 'MISSING_DATA',
            'severity': 'BLOCK',
            'message': 'Brak mapy akt — BOOTSTRAP wymagany przed TRYB_PISMO',
            'action': 'Wykonaj BOOTSTRAP: build_inventory → KILLER_DISCOVERY → strategia → PACK_PISMO → TRYB_PISMO',
            'blocks_mode': 'TRYB_PISMO',
        })

    # Priorytet 7 — risk matrix KRYTYCZNE
    if wants_p and rms == 'KRYTYCZNE':
        conflicts.append({
            'priority': 7,
            'type': 'MISSING_CARRIER',
            'severity': 'BLOCK',
            'message': 'LITIGATION_RISK_MATRIX: poziom KRYTYCZNY — pismo zablokowane',
            'action': 'Mitiguj ryzyko krytyczne (risk-matrix.md) → ponownie uruchom risk_matrix.py → brak KRYTYCZNYCH = zielone światło',
            'blocks_mode': 'TRYB_PISMO',
        })

    # Priorytet 8 — brakujące dokumenty krytyczne
    if miss_docs > 0:
        conflicts.append({
            'priority': 8,
            'type': 'MISSING_DATA',
            'severity': 'WARN',
            'message': f'{miss_docs} brakujących dokumentów krytycznych',
            'action': 'Pobierz brakujące dokumenty. Jeśli niemożliwe — oznacz jako [NIEUSTALONA BLOKUJĄCA] i kontynuuj.',
            'blocks_mode': None,
        })

    return sorted(conflicts, key=lambda x: x['priority'])


def detect_mode(state: dict) -> dict:
    """Wykryj tryb pracy i zwróć pełny raport decyzyjny."""
    cmd       = (state.get('operator_command') or '').lower()
    has_mapa  = bool(state.get('mapa_sprawy_wersja'))
    has_inv   = bool(state.get('has_inventory_dataset'))
    new_docs  = int(state.get('new_documents_count') or 0)
    sparse    = bool(state.get('sparse_material'))
    analysis  = bool(state.get('analysis_complete'))
    pack      = bool(state.get('material_do_pisma_istnieje'))
    teoria    = bool(state.get('teoria_wybrana'))
    reconstr  = bool(state.get('argumenty_wzmocnione'))
    hours     = state.get('deadline_hours')
    data_c    = int(state.get('data_conflicts_count') or 0)
    rms       = state.get('risk_matrix_status', 'NIEOCENIONE')
    has_killer = bool(state.get('killer_path'))
    has_paths  = bool(state.get('sciezki_wygrywajace'))

    wants_p   = any(k in cmd for k in PLEADING_KW)
    wants_s   = any(k in cmd for k in STRATEGY_KW)
    wants_o   = any(k in cmd for k in OFFENSIVE_KW)
    wants_i   = any(k in cmd for k in INTAKE_KW)
    wants_k   = any(k in cmd for k in KILLER_KW)
    is_emerg  = any(k in cmd for k in EMERGENCY_KW) or (hours is not None and hours <= 24)

    conflicts = analyze_conflicts(state)
    blocking  = [c for c in conflicts if c.get('blocks_mode') or c['severity'] == 'CRIT']
    critical_blocked, high_blocked = check_lock_system(state)

    # Rollback wymagany gdy CRITICAL locki naruszone
    rollback_required = bool(critical_blocked and (wants_p or analysis))

    # TRYB_PISMO — tylko gdy wszystkie warunki spełnione
    pismo_ready = (
        wants_p and has_mapa and pack and teoria and reconstr and
        not critical_blocked and data_c <= 2 and rms != 'KRYTYCZNE'
    )

    # Wykrywanie trybu — hierarchia
    if is_emerg:
        mode = 'PROCEDURAL_EMERGENCY'
        reason = 'Krytyczny termin procesowy — tryb awaryjny'
    elif critical_blocked and not is_emerg and (wants_p or (analysis and pack)):
        mode = 'LOCK_RESOLUTION'
        reason = f"CRITICAL locki wymagają odblokowania przed TRYB_PISMO: {', '.join(critical_blocked)}"
    elif pismo_ready:
        mode = 'TRYB_PISMO'
        reason = 'Wszystkie warunki spełnione — gotowy do sporządzenia pisma'
    elif wants_p and not pismo_ready:
        mode = 'ANALIZA_STRATEGIA'
        reason = 'Pismo żądane, ale brak wymaganych etapów — dokończ analizę'
    elif sparse or wants_i:
        mode = 'INTAKE'
        reason = 'Materiał szczątkowy lub wywiad wymagany'
    elif not has_mapa:
        mode = 'BOOTSTRAP'
        reason = 'Brak mapy akt — pierwsza analiza akt'
    elif new_docs > 0:
        mode = 'DELTA'
        reason = f'{new_docs} nowych dokumentów — aktualizacja mapy akt'
    elif wants_k or (has_mapa and not has_killer):
        mode = 'KILLER_DISCOVERY'
        reason = 'Mapa akt gotowa — uruchom KILLER_DISCOVERY_ENGINE (7 warstw)'
    elif has_mapa and has_killer and not has_paths:
        mode = 'ANALIZA_STRATEGIA'
        reason = 'Killer znany — buduj WINNING_PATHS_RANKING i LITIGATION_DECISION'
    elif wants_s or wants_o or (has_mapa and not pack):
        mode = 'ANALIZA_STRATEGIA'
        reason = 'Analiza i strategia wymagane'
    elif has_mapa and pack and not reconstr:
        mode = 'RECONSTRUCTION'
        reason = 'PACK_PISMO istnieje — uruchom RECONSTRUCTION ENGINE przed TRYB_PISMO'
    else:
        mode = 'ANALIZA_STRATEGIA'
        reason = 'Kontynuacja analizy'

    return {
        'mode':              mode,
        'reason':            reason,
        'next_steps':        NEXT_STEPS.get(mode, ''),
        'conflicts':         conflicts,
        'blocking_conflicts':blocking,
        'rollback_required': rollback_required,
        'lock_system': {
            'critical_blocked': critical_blocked,
            'high_blocked':     high_blocked,
            'all_critical_clear': not bool(critical_blocked),
        },
        'pismo_ready':       pismo_ready,
        'state_summary': {
            'mapa_sprawy_wersja':            has_mapa,
            'has_inventory_dataset':   has_inv,
            'new_documents_count':     new_docs,
            'analysis_complete':       analysis,
            'material_do_pisma_istnieje':       pack,
            'teoria_wybrana':          teoria,
            'argumenty_wzmocnione': reconstr,
            'killer_path_exists':      has_killer,
            'sciezki_wygrywajace_exists':    has_paths,
            'risk_matrix_status':      rms,
            'data_conflicts_count':    data_c,
        },
    }


def pretty_print(result: dict) -> None:
    mode     = result['mode']
    reason   = result['reason']
    nsteps   = result['next_steps']
    confs    = result['conflicts']
    rollback = result['rollback_required']
    locks    = result['lock_system']
    pismo_ok = result['pismo_ready']

    lines = [
        '',
        '╔══════════════════════════════════════════════════════════╗',
        '║         DANACO LexAI Pro — ROUTER STANU v8.2.1    ║',
        '╚══════════════════════════════════════════════════════════╝',
        '',
        f'  TRYB:        {mode}',
        f'  POWÓD:       {reason}',
        f'  KOLEJNY KROK: {nsteps}',
        '',
    ]

    if rollback:
        lines.append('  ⛔ ROLLBACK WYMAGANY — cofnij ostatni output i odblokuj CRITICAL locki')
        lines.append('')

    # Lock System status
    if locks['critical_blocked']:
        lines.append(f"  ⛔ CRITICAL LOCKI ZABLOKOWANE: {', '.join(locks['critical_blocked'])}")
        lines.append('     → Uruchom: python skrypty/walidator_blokad.py --mode check state.json')
    else:
        lines.append('  ✅ CRITICAL locki: wszystkie odblokowane')
    if locks['high_blocked']:
        lines.append(f"  ⚠️  HIGH locki zablokowane: {', '.join(locks['high_blocked'])}")
    lines.append('')

    # Pismo status
    pismo_icon = '✅' if pismo_ok else '❌'
    lines.append(f'  {pismo_icon} TRYB_PISMO gotowy: {"TAK" if pismo_ok else "NIE"}')
    lines.append('')

    # Konflikty
    if confs:
        crit_c = [c for c in confs if c['severity'] == 'CRIT']
        block_c = [c for c in confs if c['severity'] == 'BLOCK']
        warn_c  = [c for c in confs if c['severity'] == 'WARN']

        if crit_c:
            lines.append(f'  ⛔ KRYTYCZNE ({len(crit_c)}):')
            for c in crit_c:
                lines.append(f'     [{c["type"]}] {c["message"]}')
                lines.append(f'     → {c["action"]}')
        if block_c:
            lines.append(f'  🔴 BLOKUJĄCE ({len(block_c)}):')
            for c in block_c:
                lines.append(f'     [{c["type"]}] {c["message"]}')
                lines.append(f'     → {c["action"]}')
        if warn_c:
            lines.append(f'  🟡 OSTRZEŻENIA ({len(warn_c)}):')
            for c in warn_c:
                lines.append(f'     [{c["type"]}] {c["message"]}')

    lines.append('')
    print('\n'.join(lines))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='DANACO v8.2.1 — Project State Router')
    parser.add_argument('path', nargs='?', default='-',
                        help='Plik state.json lub - (stdin)')
    parser.add_argument('--pretty', action='store_true',
                        help='Czytelny output zamiast JSON')
    args = parser.parse_args()

    state  = load(args.path)
    result = detect_mode(state)

    if args.pretty:
        pretty_print(result)
    else:
        print(json.dumps(result, ensure_ascii=False, indent=2))

    # Exit code: 0 = OK lub non-blocking; 1 = blokujące konflikty
    has_blocking = any(
        c['severity'] in ('CRIT', 'BLOCK')
        for c in result['conflicts']
    )
    sys.exit(1 if has_blocking else 0)
