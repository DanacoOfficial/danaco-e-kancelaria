#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — kontrola_jakosci.py  [v8.2.1]
Kontrole jakości dla inwentarza, analizy i pisma procesowego.

Wymusza DANACO wynikowość: kontrole sprawdzają nie tylko formalną poprawność,
ale pełność ofensywną — czy każde zagadnienie prowadzi do zarzutu.

Tryby:
    inventory          — Gate 0+1: reżim + formalności inwentarza
    analysis           — Gate 2+3: dowody + prawo + wynikowość
    pleading-preflight — Gate 4:   pismo przed finalnym outputem

Użycie:
    python skrypty/kontrola_jakosci.py --mode inventory inwentarz.json
    python skrypty/kontrola_jakosci.py --mode analysis matryca.json
    python skrypty/kontrola_jakosci.py --mode pleading-preflight pismo.md
    python skrypty/kontrola_jakosci.py --mode pleading-preflight pismo.md --strict
"""
from __future__ import annotations
import argparse, json, re, sys
from pathlib import Path

# ── Zabronione frazy w pismach ────────────────────────────────────────────────
BANNED_SOFT = [
    r'wydaje się', r'można przyjąć', r'mozna przyjac',
    r'należy rozważyć', r'nalezy rozwazyc',
    r'jeżeli .*wskaz', r'jesli .*wskaz',
    r'warto zauważyć', r'warto zauwazyc',
    r'być może', r'byc moze',
    r'w ocenie autora', r'zdaniem autora',
    r'nie można wykluczyć',
    r'w pewnym sensie',
    r'o ile dokumenty', r'jeżeli dokumenty', r'jeśli dokumenty',
    r'można by argumentować',
    r'trudno jednoznacznie',
]
BANNED_SCHOOLISH = [
    r'po pierwsze[,\s]', r'po drugie[,\s]', r'po trzecie[,\s]',
    r'warto podkreślić', r'warto podkreslic',
    r'niniejszym chciałbym', r'niniejszym chcialbym',
    r'jak wynika z powyższego',
    r'na wstępie należy wskazać',
    r'przede wszystkim należy zaznaczyć',
    r'należy wskazać, że warto',
]
BANNED_FIRST_PERSON = [
    r'\bja\b', r'\bwnoszę\b', r'\buważam\b', r'\bmoim zdaniem\b',
    r'\bw moim przekonaniu\b', r'\buważałem\b',
]
# Sygnały zakotwiczenia w normie prawnej (Gate B)
NORM_SIGNALS = [
    r'art\.\s*\d', r'§\s*\d', r'ustawa', r'kodeks',
    r'\bkpc\b', r'\bkpk\b', r'\bkc\b', r'\bkk\b', r'\bkpa\b',
    r'uchwała', r'wyrok.*sąd', r'sygn\.', r'orzecz',
]
# Sygnały zakotwiczenia w fakcie z akt
FACT_SIGNALS = [
    r'z dokumentu', r'z akt', r'z pisma', r'z dnia', r'wynika',
    r'stwierdza', r'wskazuje', r'oświadcz', r'doręczon', r'dowodem',
    r'wykazano', r'potwierdza',
]



# ── Lock System — sygnały naruszeń w piśmie ───────────────────────────────────
LOCK_VIOLATIONS = [
    r'argument ten jest słabszy',
    r'choć brak jest bezpośredniego dowodu',
    r'mimo że okoliczności nie są w pełni',
    r'nawet jeśli ten argument nie przekona',
    r'nie potwierdzono',        # W piśmie — niedopuszczalne
    r'wymaga weryfikacji',      # W piśmie — niedopuszczalne
    r'hipoteza robocza',        # W piśmie — niedopuszczalne
    r'hipoteza orzecznicza',    # W piśmie — niedopuszczalne
    r'roboczy',                 # W piśmie — niedopuszczalne
]

def load(path):
    text = Path(path).read_text(encoding='utf-8') if path else sys.stdin.read()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return text


# ── Gate inventory (0+1) ──────────────────────────────────────────────────────

def gate_inventory(data: dict) -> tuple[list[str], list[str]]:
    errors, warnings = [], []
    docs = data.get('documents', []) if isinstance(data, dict) else []

    if not docs:
        errors.append('BŁĄD: inwentarz nie zawiera dokumentów')
        return errors, warnings

    for doc in docs:
        doc_id = doc.get('doc_id', 'UNKNOWN')
        # Pola obowiązkowe
        for key in ['doc_id', 'file_name_or_label', 'document_type',
                    'source_pages_or_span', 'review_level', 'materiality']:
            if not doc.get(key):
                errors.append(f"BŁĄD [{doc_id}]: brak pola '{key}'")
        # Rdzeń akt → obowiązkowo DEEP
        if doc.get('materiality') == 'core' and doc.get('review_level') != 'DEEP':
            errors.append(f"BŁĄD [{doc_id}]: dokument rdzeniowy musi być DEEP")
        # Wynikowość — processual_potential
        if not doc.get('processual_potential'):
            warnings.append(
                f"OSTRZEŻENIE [{doc_id}]: brak 'processual_potential' — "
                f"mapa akt nie spełnia standardu DANACO (baza amunicji procesowej)"
            )
        # Dekonstrukcja dla dokumentów przeciwnika/sądu
        if doc.get('role_in_case') in {
            'pismo_przeciwnika', 'wyrok', 'uzasadnienie', 'postanowienie', 'opinia', 'decyzja'
        } and not doc.get('deconstruction_targets'):
            warnings.append(
                f"OSTRZEŻENIE [{doc_id}]: dokument strony przeciwnej/sądu "
                f"bez 'deconstruction_targets' — wymagana dekonstrukcja stanowiska"
            )

    # Wynikowość globalna
    n_potential = sum(1 for d in docs if d.get('processual_potential'))
    if n_potential == 0:
        errors.append(
            'BŁĄD WYNIKOWOŚCI: żaden dokument nie ma processual_potential — '
            'mapa akt nie spełnia standardu DANACO'
        )

    # Sprawdzenie kompletności naglowek_sprawy
    ch = data.get('naglowek_sprawy', {})
    for field in ['rezim', 'etap', 'rola_strony']:
        if not ch.get(field):
            warnings.append(f"OSTRZEŻENIE naglowek_sprawy: brak pola '{field}'")

    return errors, warnings


# ── Gate analysis (2+3) ───────────────────────────────────────────────────────

def gate_analysis(data: dict) -> tuple[list[str], list[str]]:
    errors, warnings = [], []
    issues = data.get('issues', []) if isinstance(data, dict) else []

    if not issues:
        errors.append('BŁĄD: matryca argumentacyjna nie zawiera zagadnień / wpisów PVP')
        return errors, warnings

    usable = [i for i in issues
              if i.get('processual_strength') in {'hard', 'mixed', 'narrative', 'counterattack'}]
    if not usable:
        errors.append('BŁĄD: matryca nie ma żadnego użytecznego nośnika procesowego')

    offensive = [i for i in issues
                 if i.get('processual_strength') in {'counterattack', 'hard', 'mixed'}]
    if not offensive:
        warnings.append(
            'OSTRZEŻENIE: brak zagadnień ofensywnych (hard/mixed/counterattack) — '
            'strategia jest wyłącznie defensywna; wymagane sformułowanie wariantu ofensywnego A'
        )

    for issue in issues:
        iid = issue.get('issue_id', 'UNKNOWN')
        if not issue.get('offensive_actions'):
            warnings.append(
                f"OSTRZEŻENIE [{iid}]: brak 'offensive_actions' — "
                f"każde zagadnienie musi prowadzić do konkretnego zarzutu lub wniosku procesowego"
            )
        if not issue.get('deconstruction'):
            warnings.append(
                f"OSTRZEŻENIE [{iid}]: brak 'deconstruction' — "
                f"stanowisko przeciwnika nie zostało zdekonstruowane"
            )
        if not issue.get('lex_support'):
            warnings.append(
                f"OSTRZEŻENIE [{iid}]: brak 'lex_support' — "
                f"Gate B: zagadnienie bez pokrycia orzeczniczego z LEX_PDF"
            )
        if issue.get('processual_strength') == 'weak' and not issue.get('weaknesses'):
            warnings.append(
                f"OSTRZEŻENIE [{iid}]: zagadnienie 'weak' bez analizy słabości — "
                f"wskaż co wymaga wzmocnienia"
            )

    return errors, warnings


# ── Gate pleading-preflight (4) ───────────────────────────────────────────────

def gate_pleading_preflight(text: str, strict: bool = False) -> tuple[list[str], list[str]]:
    errors, warnings = [], []
    lower = text.lower()

    # 1. Frazy hedgingowe
    for pat in BANNED_SOFT:
        matches = re.findall(pat, lower)
        if matches:
            errors.append(f"BŁĄD HEDGING: '{pat}' ({len(matches)}x) — usunąć; formuluj stanowczo")

    # 2. Styl szkolny
    for pat in BANNED_SCHOOLISH:
        if re.search(pat, lower):
            errors.append(f"BŁĄD STYL SZKOLNY: '{pat}' — zakaz; użyj asertywnej narracji procesowej")

    # 3. Narracja pierwszoosobowa
    for pat in BANNED_FIRST_PERSON:
        if re.search(pat, lower):
            errors.append(
                f"BŁĄD PIERWSZA OSOBA: '{pat}' — zakaz; użyj formy bezosobowej lub roli procesowej"
            )

    # 4. Warunkowość nadmierna
    cond = len(re.findall(r'\b(jeżeli|jeśli|o ile|pod warunkiem)\b', lower))
    if cond >= 4:
        errors.append(
            f"BŁĄD WARUNKOWOŚĆ: {cond} zdań warunkowych — stanowisko procesowe musi być stanowcze"
        )

    # 5. Bullet points w uzasadnieniu
    bullets = len(re.findall(r'^\s*[-•·]\s', text, re.MULTILINE))
    if bullets > 3:
        errors.append(
            f"BŁĄD WYPUNKTOWANIA: {bullets} linii z bulletami — "
            "uzasadnienie musi być wywodem narracyjnym (zakaz bullet points)"
        )

    # 6. Zakotwiczenie w rolach procesowych
    party_refs = sum(lower.count(p) for p in
                     ['powód', 'pozwany', 'skarżący', 'wnioskodawca', 'oskarżony', 'pokrzywdzony'])
    if party_refs < 3:
        warnings.append(
            "OSTRZEŻENIE: pismo słabo zakotwiczone w rolach procesowych stron — "
            "uzasadnienie powinno konsekwentnie używać roli procesowej (Powód, Pozwany, Skarżący...)"
        )

    # 7. Dowody / załączniki
    if not re.search(r'dowód:|załącznik|zalacznik', lower):
        errors.append("BŁĄD: brak sekcji dowodów / załączników w piśmie")

    # 8. Długość minimalna
    if len(text.splitlines()) < 15:
        errors.append("BŁĄD: pismo zbyt krótkie (< 15 linii) — uzasadnienie niedostateczne")

    # 9. Normy prawne (Gate B)
    if not any(re.search(p, lower) for p in NORM_SIGNALS):
        if strict:
            errors.append("BŁĄD: brak odniesień do przepisów prawnych — pismo bez podstawy normatywnej")
        else:
            warnings.append(
                "OSTRZEŻENIE: brak odniesień do przepisów prawnych — "
                "każdy akapit wymaga mostu: fakt → dowód → norma → skutek"
            )

    # 10. Most argumentacyjny — sprawdź akapity
    paragraphs = [p.strip() for p in re.split(r'\n{2,}', text) if len(p.strip()) > 80]
    weak_paras = []
    for i, para in enumerate(paragraphs[:10], 1):
        pl = para.lower()
        has_norm = any(re.search(p, pl) for p in NORM_SIGNALS)
        has_fact = any(kw in pl for kw in FACT_SIGNALS)
        if not has_norm and not has_fact:
            weak_paras.append(i)
    if len(weak_paras) > 2:
        warnings.append(
            f"OSTRZEŻENIE: akapity {weak_paras[:5]} bez zakotwiczenia w normie lub fakcie z akt — "
            f"wymagany most: fakt → dowód → norma → skutek"
        )


    # 11. Lock System — sygnały metajęzyka analitycznego w piśmie
    for pat in LOCK_VIOLATIONS:
        if re.search(pat, lower):
            errors.append(
                f"BŁĄD LOCK_VIOLATION: '{pat}' — metajęzyk analityczny w piśmie; "
                f"argument wymaga transformacji przez RECONSTRUCTION ENGINE"
            )

    return errors, warnings


# ── Output ────────────────────────────────────────────────────────────────────

if __name__ == '__main__':
    p = argparse.ArgumentParser(description='DANACO — Quality Gates (0–4)')
    p.add_argument('--mode', required=True,
                   choices=['inventory', 'analysis', 'pleading-preflight'])
    p.add_argument('path', nargs='?', help='Plik do sprawdzenia lub - (stdin)')
    p.add_argument('--strict', action='store_true',
                   help='Ostrzeżenia traktuj jako błędy')
    p.add_argument('--pretty', action='store_true', help='Czytelny output')
    args = p.parse_args()

    payload = load(args.path)

    if args.mode == 'inventory':
        errors, warnings = gate_inventory(payload)
    elif args.mode == 'analysis':
        errors, warnings = gate_analysis(payload)
    else:
        text = payload if isinstance(payload, str) else json.dumps(payload, ensure_ascii=False)
        errors, warnings = gate_pleading_preflight(text, strict=args.strict)

    if args.strict:
        errors = errors + warnings
        warnings = []

    passed  = not errors
    verdict = 'PRZESZŁO ✅' if passed else f'NIEZALICZONE ❌ ({len(errors)} błędów)'

    if args.pretty:
        print(f"\n{'═'*55}")
        print(f"  QUALITY GATE [{args.mode.upper()}]  →  {verdict}")
        print(f"{'═'*55}")
        if errors:
            print(f"\n  ❌ BŁĘDY ({len(errors)}):")
            for e in errors:
                print(f"     • {e}")
        if warnings:
            print(f"\n  ⚠️  OSTRZEŻENIA ({len(warnings)}):")
            for w in warnings:
                print(f"     • {w}")
        if passed:
            print(f"\n  Nie wykryto problemów blokujących.")
        print()
    else:
        print(json.dumps({
            'pass':     passed,
            'mode':     args.mode,
            'errors':   errors,
            'warnings': warnings,
            'verdict':  verdict,
            'counts':   {'errors': len(errors), 'warnings': len(warnings)},
        }, ensure_ascii=False, indent=2))

    sys.exit(0 if passed else 1)
