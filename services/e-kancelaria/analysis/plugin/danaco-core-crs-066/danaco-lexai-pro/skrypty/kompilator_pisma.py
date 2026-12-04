#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — pleading_compiler.py  [v8.2.1]
Finalny compiler języka perswazji procesowej.

Zadanie: przepisanie tekstu pisma z języka roboczego / analitycznego
na język dominacji procesowej — pewny, asertywny, pełnomocniczy.

Integracja v8.2.1: Compiler jest krokiem 4 pipeline PISMO:
PACK_PISMO → persuasion-compiler.md → ten skrypt → walidator_pisma.py → walidator_orzecznictwa.py
Uruchamiaj po złożeniu pełnego PACK_PISMO, przed finalnym outputem kanwy.
Sygnały LOCK_VIOLATION w wynikach = argument wymagający cofnięcia do RECONSTRUCTION ENGINE.

Zasada: nie chodzi o kosmetykę stylistyczną.
Chodzi o wymazanie każdego śladu myślenia roboczego z finalnego tekstu.

Transformacje:
  1. Usunięcie hedgingu i metajęzyka ostrożności
  2. Usunięcie struktur odsyłających do wcześniejszej analizy
  3. Zamknięcie każdego zdania na konkluzję (bez otwartych końcówek)
  4. Przekształcenie opisów w twierdzenia procesowe
  5. Wzmocnienie frazy sprawczej (Powód wykazał / Pozwany naruszył)
  6. Usunięcie rozbieżności — każde zdanie rozstrzyga na korzyść strony
  7. Eliminacja trybu warunkowego przy pewnych faktach
  8. Wzmocnienie tez orzeczniczych do poziomu kotwicy dowodowej

Wejscie: plik .md z draftem pisma
Wyjscie: plik .md z pismem po kompilacji + diff zmian

Uzycie:
    python skrypty/pleading_compiler.py draft.md
    python skrypty/pleading_compiler.py draft.md --output pismo_final.md
    python skrypty/pleading_compiler.py draft.md --diff
    python skrypty/pleading_compiler.py draft.md --check-only
"""
from __future__ import annotations
import argparse, re, sys
from dataclasses import dataclass, field
from pathlib import Path


# ── Słownik transformacji ─────────────────────────────────────────────────────
# Kazda para: (wzorzec_regex, zamiennik)
# Zamiennik moze zawierac grupy regex $1, $2 przez \1 \2

@dataclass
class Transform:
    pattern:     str
    replacement: str
    description: str
    category:    str   # hedging / conditional / meta / weak_verb / opener
    flags:       int   = re.IGNORECASE


TRANSFORMS: list[Transform] = [

    # ── Hedging — frazy ostrożnościowe ────────────────────────────────────────
    Transform(r'\bwydaje się,?\s*że\b',       'wynika jednoznacznie, że',     'hedging→jasne',       'hedging'),
    Transform(r'\bmożna przyjąć,?\s*że\b',    'należy przyjąć, że',           'hedging→pewne',       'hedging'),
    Transform(r'\bwarto zauważyć,?\s*że\b',   'istotne jest, że',             'hedging→asertywne',   'hedging'),
    Transform(r'\bnie można wykluczyć,?\s*że\b', 'wynika, że',               'hedging→pewne',       'hedging'),
    Transform(r'\bbyć może\b',                'bezspornie',                   'hedging→pewne',       'hedging'),
    Transform(r'\bw pewnym sensie\b',         '',                             'hedging→usuń',        'hedging'),
    Transform(r'\bswoiście\b',                '',                             'hedging→usuń',        'hedging'),
    Transform(r'\bniejako\b',                 '',                             'hedging→usuń',        'hedging'),
    Transform(r'\bprawdopodobnie\b',          'bezspornie',                   'hedging→pewne',       'hedging'),
    Transform(r'\bwydaje się być\b',          'jest',                         'hedging→wprost',      'hedging'),
    Transform(r'\bzdaje się,?\s*że\b',        'wynika, że',                   'hedging→pewne',       'hedging'),
    Transform(r'\bw ocenie [a-zą-ź]+\b',     '',                             'hedging→usuń autora', 'hedging'),
    Transform(r'\bzdaniem [a-zą-ź]+\b',      '',                             'hedging→usuń autora', 'hedging'),

    # ── Metajęzyk roboczy ─────────────────────────────────────────────────────
    Transform(r'\bargument ten jest słabszy,?\s*jednak\b', '',               'meta→usuń',           'meta'),
    Transform(r'\bchoć brak jest bezpośredniego dowodu\b', '',               'meta→usuń',           'meta'),
    Transform(r'\bmimo że okoliczności nie są w pełni\b',  '',               'meta→usuń',           'meta'),
    Transform(r'\bnawet jeśli ten argument nie przekona\b', '',              'meta→usuń',           'meta'),
    Transform(r'\bjak wskazano powyżej\b',    '',                            'meta→usuń',           'meta'),
    Transform(r'\bjak wynika z powyższego\b', '',                            'meta→usuń',           'meta'),
    Transform(r'\bna wstępie należy wskazać,?\s*że\b', '',                   'meta→usuń',           'meta'),
    Transform(r'\bprzede wszystkim należy zaznaczyć,?\s*że\b', '',           'meta→usuń',           'meta'),
    Transform(r'\bniniejsze pismo ma na celu\b', 'Pismo wykazuje',           'meta→asertywne',      'meta'),
    Transform(r'\bw świetle powyższych rozważań\b', '',                      'meta→usuń',           'meta'),
    Transform(r'\bjak to zostanie wykazane poniżej\b', '',                   'meta→usuń',           'meta'),
    Transform(r'\bw ramach niniejszego pisma\b', '',                         'meta→usuń',           'meta'),

    # ── Tryb warunkowy przy pewnych faktach ────────────────────────────────────
    Transform(r'\bjeżeli .*?wynika z akt\b',  r'Z akt wynika',              'cond→pewne',          'conditional'),
    Transform(r'\bjeśli .*?wynika z dokumentów\b', r'Z dokumentów wynika',  'cond→pewne',          'conditional'),
    Transform(r'\bo ile .*?jest prawdą\b',    '',                            'cond→usuń',           'conditional'),
    Transform(r'\bpod warunkiem że\b',        'ponieważ',                    'cond→pewne',          'conditional'),

    # ── Słabe czasowniki sprawcze → dominacja ─────────────────────────────────
    Transform(r'\b(Powód|Skarżący|Wnioskodawca) próbuje wykazać\b',
              r'\1 wykazuje',                                                'verb→mocne',          'weak_verb'),
    Transform(r'\b(Powód|Skarżący|Wnioskodawca) stara się udowodnić\b',
              r'\1 udowadnia',                                               'verb→mocne',          'weak_verb'),
    Transform(r'\b(Pozwany|Organ) mógłby twierdzić\b',
              r'\1 twierdzi, lecz twierdzenie to jest bezpodstawne, gdyż',   'verb→dekonstrukcja',  'weak_verb'),
    Transform(r'\b(Pozwany|Organ) mógłby podnosić\b',
              r'\1 podnosi, jednakże twierdzenie to jest bezzasadne',         'verb→dekonstrukcja',  'weak_verb'),
    Transform(r'\bwydaje się uzasadnione\b',  'jest uzasadnione',            'verb→pewne',          'weak_verb'),
    Transform(r'\bzdaje się, że można\b',     'należy',                      'verb→mocne',          'weak_verb'),
    Transform(r'\b(należy|warto) rozważyć\b', 'niezbędne jest',              'verb→imperatyw',      'weak_verb'),
    Transform(r'\bwydaje się właściwe\b',     'jest konieczne',               'verb→pewne',          'weak_verb'),

    # ── Słabe otwierające zdań → teza stanowcza ───────────────────────────────
    Transform(r'^(\s*)Można wskazać,?\s*że\b', r'\1Wynika jednoznacznie, że', 'opener→teza',        'opener'),
    Transform(r'^(\s*)Warto podkreślić,?\s*że\b', r'\1Istotne jest, że',     'opener→teza',        'opener'),
    Transform(r'^(\s*)Po pierwsze[,\s]',       r'\1',                         'opener→usuń',        'opener'),
    Transform(r'^(\s*)Po drugie[,\s]',         r'\1',                         'opener→usuń',        'opener'),
    Transform(r'^(\s*)Po trzecie[,\s]',        r'\1',                         'opener→usuń',        'opener'),

    # ── Frazy opisowe → procesowe ─────────────────────────────────────────────
    Transform(r'\bmoże świadczyć o\b',        'świadczy o',                   'desc→procesowe',     'hedging'),
    Transform(r'\bwskazuje na możliwość\b',   'dowodzi',                      'desc→procesowe',     'hedging'),
    Transform(r'\bsugeruje, że\b',            'potwierdza, że',               'desc→procesowe',     'hedging'),
    Transform(r'\bzdaje się wskazywać na\b',  'wskazuje na',                  'desc→procesowe',     'hedging'),
    Transform(r'\bpowoduje wątpliwości co do\b', 'wyklucza',                  'desc→pewne',         'hedging'),
    Transform(r'\brodzi pytanie, czy\b',      'dowodzi, że nie',              'desc→zamkniete',     'hedging'),
    Transform(r'\bbudzi wątpliwości\b',       'jest bezpodstawne',            'desc→zamkniete',     'hedging'),
    Transform(r'\bpozostawia wiele do życzenia\b', 'jest wadliwe i narusza',  'desc→zarzut',        'hedging'),
]

# Wzorce do wykrycia (nie transformuj — sygnalizuj pozostaly hedging)
RESIDUAL_HEDGING = [
    r'\btrudno jednoznacznie\b',
    r'\bnie jest pewne, czy\b',
    r'\bkwestia ta jest sporna\b',
    r'\bzależy od interpretacji\b',
    r'\bw zależności od\b',
    r'\bmoże, ale nie musi\b',
]


# ── Kompilator ────────────────────────────────────────────────────────────────

@dataclass
class CompileResult:
    original:  str
    compiled:  str
    changes:   list[dict] = field(default_factory=list)
    residual:  list[str]  = field(default_factory=list)

    @property
    def change_count(self) -> int:
        return len(self.changes)

    @property
    def is_clean(self) -> bool:
        return not self.residual


def compile_pleading(text: str) -> CompileResult:
    """
    Kompiluj tekst pisma z języka roboczego na język dominacji procesowej.
    """
    compiled   = text
    changes    = []

    for t in TRANSFORMS:
        try:
            new_text, n = re.subn(
                t.pattern, t.replacement, compiled,
                flags=t.flags | re.MULTILINE
            )
            if n > 0:
                changes.append({
                    'description': t.description,
                    'category':    t.category,
                    'count':       n,
                    'pattern':     t.pattern[:50],
                })
                compiled = new_text
        except re.error:
            pass  # Pomiń błędne wzorce

    # Wyczyść podwójne spacje po usunięciach
    compiled = re.sub(r' {2,}', ' ', compiled)
    compiled = re.sub(r'\n{3,}', '\n\n', compiled)
    compiled = re.sub(r'^ +$', '', compiled, flags=re.MULTILINE)
    # Wyczyść zdania zaczynające się przecinkiem (po usunięciu fraz)
    compiled = re.sub(r'^\s*,\s*', '', compiled, flags=re.MULTILINE)
    compiled = re.sub(r'\(\s*\)', '', compiled)  # Puste nawiasy

    # Wykryj pozostały hedging
    residual = []
    for pat in RESIDUAL_HEDGING:
        if re.search(pat, compiled, re.IGNORECASE):
            residual.append(f"Pozostały hedging: {pat}")

    return CompileResult(
        original=text,
        compiled=compiled,
        changes=changes,
        residual=residual,
    )


def format_diff(result: CompileResult) -> str:
    """Pokaż co zostało zmienione."""
    lines = [
        f"## COMPILER DIFF — {result.change_count} zmian",
        '',
    ]
    if not result.changes:
        lines.append('Brak zmian — tekst nie wymagał kompilacji.')
        return '\n'.join(lines)

    by_cat: dict[str, list] = {}
    for c in result.changes:
        by_cat.setdefault(c['category'], []).append(c)

    cat_names = {
        'hedging':     'Hedging usunięty',
        'meta':        'Metajęzyk roboczy usunięty',
        'conditional': 'Tryb warunkowy zamknięty',
        'weak_verb':   'Słabe czasowniki wzmocnione',
        'opener':      'Otwarcia zdań przekształcone',
    }

    for cat, items in by_cat.items():
        lines.append(f"### {cat_names.get(cat, cat)} ({sum(i['count'] for i in items)}x)")
        for item in items[:5]:
            lines.append(f"  • {item['description']} ({item['count']}x)")

    if result.residual:
        lines += ['', '### ⚠️ Pozostały hedging (wymaga ręcznej korekty)']
        for r in result.residual:
            lines.append(f'  • {r}')

    return '\n'.join(lines)


def check_only(text: str) -> dict:
    """Tylko sprawdź — nie zmieniaj tekstu. Zwróć listę problemów."""
    problems = []
    lower = text.lower()

    for t in TRANSFORMS:
        try:
            matches = re.findall(t.pattern, text, flags=t.flags | re.MULTILINE)
            if matches:
                problems.append({
                    'category':    t.category,
                    'description': t.description,
                    'count':       len(matches),
                    'example':     str(matches[0])[:80],
                })
        except re.error:
            pass

    for pat in RESIDUAL_HEDGING:
        if re.search(pat, lower):
            problems.append({
                'category':    'residual_hedging',
                'description': f'Nieobsługiwany hedging: {pat}',
                'count':       1,
                'example':     pat,
            })

    return {
        'has_issues': bool(problems),
        'total':      sum(p['count'] for p in problems),
        'problems':   problems,
        'verdict':    f'WYMAGA KOMPILACJI ({len(problems)} wzorców)' if problems else 'CZYSTY',
    }


if __name__ == '__main__':
    p = argparse.ArgumentParser(description='DANACO — Compiler języka perswazji procesowej')
    p.add_argument('input',        help='Draft pisma (.md/.txt)')
    p.add_argument('--output',     default=None, help='Plik wyjściowy (domyślnie: input_compiled.md)')
    p.add_argument('--diff',       action='store_true', help='Pokaż diff zmian')
    p.add_argument('--check-only', action='store_true', dest='check_only',
                   help='Tylko sprawdź problemy, nie modyfikuj')
    args = p.parse_args()

    text = Path(args.input).read_text(encoding='utf-8')

    if args.check_only:
        result = check_only(text)
        print(f"\n{'='*55}")
        print(f"  COMPILER CHECK  →  {result['verdict']}")
        print(f"{'='*55}")
        for prob in result['problems'][:15]:
            print(f"  [{prob['category']}] {prob['description']} ({prob['count']}x)")
            print(f"    przykład: {prob['example'][:70]}")
        sys.exit(0 if not result['has_issues'] else 1)

    result = compile_pleading(text)

    if args.diff:
        print(format_diff(result))
        print()

    # Zapis
    out_path = Path(args.output) if args.output else \
               Path(args.input).with_stem(Path(args.input).stem + '_compiled')
    out_path.write_text(result.compiled, encoding='utf-8')

    print(f"Compiled: {args.input} → {out_path}")
    print(f"Zmian:    {result.change_count}")
    if result.residual:
        print(f"Pozostały hedging: {len(result.residual)} wzorców — sprawdź ręcznie")
    sys.exit(0 if result.is_clean else 1)
