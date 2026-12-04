#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — walidator_pisma.py  [v8.2.1]
Głęboki linting pisma procesowego pod kątem zgodności z DANACO.

Sprawdza: zakazy stylistyczne, pełność mostu argumentacyjnego,
strukturę narracyjną, zakotwiczenie w stronach, zakaz pierwszej osoby
i sygnały postawy ofensywnej.

Wejście: plik .md / .txt z treścią pisma procesowego
Wyjście: JSON z listą problemów i werdyktem

Użycie:
    python skrypty/walidator_pisma.py pismo.md
    python skrypty/walidator_pisma.py pismo.md --strict
    python skrypty/walidator_pisma.py pismo.md --report
"""
from __future__ import annotations
import argparse, json, re, sys
from pathlib import Path

# ── Wzorce zakazane ───────────────────────────────────────────────────────────
BANNED_SOFT = [
    r'wydaje się', r'można przyjąć', r'należy rozważyć',
    r'warto zauważyć', r'być może', r'w pewnym sensie',
    r'nie można wykluczyć', r'w ocenie autora', r'zdaniem autora',
    r'o ile dokumenty', r'jeżeli dokumenty', r'jeśli dokumenty',
    r'można by argumentować', r'trudno jednoznacznie', r'niejako',
]
BANNED_SCHOOLISH = [
    r'po pierwsze[,\s]', r'po drugie[,\s]', r'po trzecie[,\s]',
    r'warto podkreślić', r'niniejszym chciałbym',
    r'jak wynika z powyższego',
    r'na wstępie należy wskazać',
    r'przede wszystkim należy zaznaczyć',
]
BANNED_FIRST_PERSON = [
    r'\bja\b', r'\bwnoszę\b', r'\buważam\b', r'\bmoim zdaniem\b',
    r'\bw moim przekonaniu\b',
]
# Sygnały mostu argumentacyjnego
NORM_SIGNALS = [
    r'art\.\s*\d', r'§\s*\d', r'ustawa', r'kodeks',
    r'\bkpc\b', r'\bkpk\b', r'\bkc\b', r'\bkk\b', r'\bkpa\b',
    r'uchwała', r'wyrok.*sąd', r'sygn\.', r'orzecz',
]
FACT_SIGNALS = [
    r'z dokumentu', r'z akt', r'z pisma', r'z dnia', r'wynika',
    r'stwierdza', r'wskazuje', r'oświadcz', r'doręczon', r'dowodem',
    r'wykazano', r'potwierdza', r'co wynika',
]
# Sygnały postulatywności (pismo powinno formułować żądania)
POSTULATIVE_SIGNALS = [
    r'wnosi\s+się\s+o', r'żąda\s+się', r'domaga\s+się',
    r'wnoszę\s+o', r'żądam', r'wnioskuję',
]

# ── Wzorce halucynacji orzeczniczych ─────────────────────────────────────────
# Identyfikatory techniczne dokumentów (nie mogą pojawić się w piśmie)
DOC_ID_PATTERNS = [
    r'\bD\d{3}\b',             # D001, D012
    r'\bDL-\d{3}\b',          # DL-001, DL-012
    r'\bDOC_\d+\b',           # DOC_1, DOC_23
    r'\bAR-\d+\b',            # AR-1 (argument register ID)
    r'\bISS-\d+\b',           # ISS-1 (issue ID)
]

# Markery hipotez — BEZWZGLĘDNIE nie mogą pojawić się w piśmie procesowym
HIPOTEZA_MARKERS = [
    r'HIPOTEZA[\s_]ORZECZNICZA',
    r'HIPOTEZA[\s_]WEB',
    r'NIEKOMPLETNE',
    r'WYMAGA[\s_]WERYFIKACJI',
    r'DO[\s_]WERYFIKACJI',
    r'NIEZWALIDOWANE',
    r'status[:\s]*hipoteza',
    r'\[hipoteza\]',
    r'\[niezwalidowane\]',
    r'\[do weryfikacji\]',
]

# Markery wewnętrzne systemu DANACO (nie mogą wyciekać do pisma)
INTERNAL_MARKERS = [
    r'\[AKTA:',
    r'\[LEX_MD:',
    r'\[LEX_PDF:',
    r'LEX_SN_ORZECZNICTWO',
    r'LEX_SA_ORZECZNICTWO',
    r'carrier_type',
    r'processual_strength',
    r'offensive_action',
    r'TRYB_ZRODLA',
    r'TRYB_PISMO',
    r'Gate\s*[0-4]',
    r'CP-[0-6]',
]

# Wzorzec sygnatury sadowej (do detekcji w piśmie)
SYG_PATTERN_PISMA = re.compile(
    r'\b([IVX]+\s+[A-Z]{1,4}[a-z]?(?:/[A-Z][a-z]*)?\s+\d+/\d{2,4})\b'
)


def load(path: str | None) -> str:
    return Path(path).read_text(encoding='utf-8') if path else sys.stdin.read()


def load_json(path: str | None) -> dict | list:
    if path:
        return json.loads(Path(path).read_text(encoding='utf-8'))
    return {}


# ── Walidacja anty-halucynacyjna ─────────────────────────────────────────────

def check_hallucination_markers(text: str) -> list[dict]:
    """Wykryj markery hipotez orzeczniczych w piśmie — bezwzględna blokada."""
    issues = []
    for pat in HIPOTEZA_MARKERS:
        matches = list(re.finditer(pat, text, re.IGNORECASE))
        for m in matches:
            # Kontekst: 60 znaków wokol
            start = max(0, m.start() - 30)
            end   = min(len(text), m.end() + 30)
            context = text[start:end].replace('\n', ' ')
            issues.append({
                'type':    'hipoteza_in_pleading',
                'desc':    (f'BLOKADA HALUCYNACJI: marker "{m.group()}" wykryty w piśmie. '
                            f'Orzeczenie ze statusem hipotezy nie może wejść do pisma. '
                            f'Kontekst: ...{context}...'),
                'pos':     m.start(),
            })
    return issues


def check_doc_id_leaks(text: str) -> list[dict]:
    """Wykryj identyfikatory techniczne dokumentów w piśmie."""
    issues = []
    for pat in DOC_ID_PATTERNS:
        matches = list(re.finditer(pat, text))
        for m in matches:
            issues.append({
                'type':    'doc_id_in_pleading',
                'desc':    (f'Identyfikator techniczny "{m.group()}" w piśmie — '
                            f'niedopuszczalny w dokumencie procesowym. '
                            f'Używaj nazw dokumentów z akt sprawy.'),
                'pos':     m.start(),
            })
    return issues


def check_internal_markers(text: str) -> list[dict]:
    """Wykryj wewnętrzne markery systemu DANACO w piśmie."""
    issues = []
    for pat in INTERNAL_MARKERS:
        matches = list(re.finditer(pat, text, re.IGNORECASE))
        for m in matches:
            issues.append({
                'type':    'internal_marker_in_pleading',
                'desc':    (f'Marker wewnętrzny DANACO "{m.group()}" wykryty w piśmie. '
                            f'Elementy systemu analizy nie mogą przenikać do pisma procesowego.'),
                'pos':     m.start(),
            })
    return issues


def check_ungrounded_citations(text: str, register: list[dict] | None = None) -> list[dict]:
    """Wykryj sygnatury w piśmie które nie mają pokrycia w rejestrze.

    Jezeli rejestr jest dostepny — kazda sygnatura w pismie MUSI miec
    odpowiadajacy wpis w rejestrze ze statusem ZWALIDOWANE/ZWALIDOWANE_WEB/DOSTARCZONE_OPERATOR.
    """
    if register is None:
        return []  # Bez rejestru nie mozna weryfikowac (walidator_orzecznictwa robi to osobno)

    issues = []
    sigs_in_text = set(SYG_PATTERN_PISMA.findall(text))

    # Zbuduj indeks rejestru
    ALLOWED = {'ZWALIDOWANE', 'ZWALIDOWANE_WEB', 'DOSTARCZONE_OPERATOR'}
    reg_sigs: dict[str, str] = {}  # norm_sig -> status
    for entry in register:
        sig = entry.get('sygnatura', '')
        if sig:
            norm = re.sub(r'\s+', ' ', sig.strip().upper())
            reg_sigs[norm] = entry.get('status_walidacji', entry.get('status', ''))

    for sig in sigs_in_text:
        norm = re.sub(r'\s+', ' ', sig.strip().upper())
        if norm not in reg_sigs:
            issues.append({
                'type': 'citation_not_in_register',
                'desc': (f'Sygnatura {sig} w piśmie nie ma wpisu w rejestrze argumentów. '
                         f'Każde orzeczenie w piśmie MUSI być zarejestrowane i zwalidowane.'),
            })
        else:
            status = reg_sigs[norm]
            if status not in ALLOWED:
                issues.append({
                    'type': 'citation_forbidden_status',
                    'desc': (f'Sygnatura {sig} ma status "{status}" — '
                             f'niedopuszczalny w piśmie. Wymagany: {ALLOWED}.'),
                })

    return issues


def check_argument_bridges(text: str) -> list[dict]:
    """Sprawdź czy akapity zawierają most fakt → norma → skutek."""
    paragraphs = [p.strip() for p in re.split(r'\n{2,}', text) if len(p.strip()) > 80]
    issues = []
    for i, para in enumerate(paragraphs, 1):
        lower    = para.lower()
        has_norm = any(re.search(p, lower) for p in NORM_SIGNALS)
        has_fact = any(kw in lower for kw in FACT_SIGNALS)
        if not has_norm and not has_fact and i <= 12:
            issues.append({
                'type': 'missing_argument_bridge',
                'para': i,
                'desc': (
                    f"Akapit {i}: brak zakotwiczenia w normie prawnej ani w fakcie z akt — "
                    f"ogólnik bez mostu procesowego (fakt → dowód → norma → skutek)"
                ),
            })
    return issues


def lint(text: str, strict: bool = False, register: list[dict] | None = None) -> dict:
    hits  = []
    lower = text.lower()

    # 1. Frazy hedgingowe
    for pat in BANNED_SOFT:
        if re.search(pat, lower):
            hits.append({
                'type':    'hedging',
                'pattern': pat,
                'desc':    f"Niedozwolona miękka fraza: '{pat}' — formuluj stanowczo i asertywnie",
            })

    # 2. Styl szkolny
    for pat in BANNED_SCHOOLISH:
        if re.search(pat, lower):
            hits.append({
                'type':    'schoolish',
                'pattern': pat,
                'desc':    f"Styl szkolny: '{pat}' — zakaz; użyj asertywnej narracji",
            })

    # 3. Pierwsza osoba
    for pat in BANNED_FIRST_PERSON:
        if re.search(pat, lower):
            hits.append({
                'type':    'first_person',
                'pattern': pat,
                'desc':    f"Narracja pierwszoosobowa: '{pat}' — użyj roli procesowej strony",
            })

    # 4. Bullet points w tekście
    bullets = len(re.findall(r'^\s*[-•·]\s', text, re.MULTILINE))
    if bullets > 3:
        hits.append({
            'type': 'bullets_in_pleading',
            'desc': f"{bullets} linii wypunktowanych — zakaz w uzasadnieniu; wywód narracyjny",
        })

    # 5. Nadmierna warunkowość
    cond = len(re.findall(r'\b(jeżeli|jeśli|o ile|pod warunkiem)\b', lower))
    if cond >= 4:
        hits.append({
            'type': 'excessive_conditionality',
            'desc': f"{cond} zdań warunkowych — stanowisko procesowe musi być stanowcze",
        })

    # 6. Pismo zbyt krótkie
    if len(text.splitlines()) < 15:
        hits.append({
            'type': 'underdeveloped',
            'desc': 'Pismo zbyt krótkie — uzasadnienie niedostateczne',
        })

    # 7. Most argumentacyjny (akapity bez normy i faktu)
    bridge_issues = check_argument_bridges(text)
    if len(bridge_issues) > 2:
        for bi in bridge_issues[:5]:
            hits.append(bi)

    # 8. Brak norm prawnych w całym piśmie
    if not any(re.search(p, lower) for p in NORM_SIGNALS):
        hits.append({
            'type': 'no_legal_norms',
            'desc': 'Brak odniesień do przepisów prawnych — pismo bez podstawy normatywnej',
        })

    # 9. Brak załączników / dowodów
    if not re.search(r'załącznik|zalacznik|dowód:', lower):
        hits.append({
            'type': 'no_attachments',
            'desc': 'Brak sekcji załączników lub powołania na dowody',
        })

    # 10. Zakotwiczenie w rolach procesowych
    party_count = sum(lower.count(p) for p in
                      ['powód', 'pozwany', 'skarżący', 'wnioskodawca', 'oskarżony', 'pokrzywdzony'])
    if party_count < 3:
        hits.append({
            'type': 'weak_party_grounding',
            'desc': (
                f"Tylko {party_count} odwołań do roli procesowej stron — "
                "uzasadnienie zbyt abstrakcyjne; każdy akapit powinien używać roli procesowej"
            ),
        })

    # 11. Postulat procesowy (petitum)
    if not any(re.search(p, lower) for p in POSTULATIVE_SIGNALS):
        hits.append({
            'type': 'no_postulate',
            'desc': 'Brak petitum / żądania procesowego — pismo musi zawierać wyraźny wniosek',
        })

    # 12. Metryki pliku w treści (zakaz w trybie MIN)
    if re.search(r'\[AKTA:|LEX_MD:|LEX_PDF:', text):
        hits.append({
            'type': 'file_metrics_in_pleading',
            'desc': 'Metryki pliku ([AKTA: / LEX_MD: / LEX_PDF:]) niedopuszczalne w piśmie — tryb MIN',
        })

    # ── BLOK ANTY-HALUCYNACYJNY (13–16) ─────────────────────────────────────

    # 13. Markery hipotez orzeczniczych
    hipoteza_issues = check_hallucination_markers(text)
    for hi in hipoteza_issues:
        hits.append(hi)

    # 14. Identyfikatory techniczne dokumentów
    doc_id_issues = check_doc_id_leaks(text)
    for di in doc_id_issues:
        hits.append(di)

    # 15. Markery wewnętrzne systemu DANACO
    internal_issues = check_internal_markers(text)
    for ii in internal_issues:
        hits.append(ii)

    # 16. Sygnatury bez pokrycia w rejestrze
    citation_issues = check_ungrounded_citations(text, register)
    for ci in citation_issues:
        hits.append(ci)

    # ── TYPY BLOKUJĄCE ──────────────────────────────────────────────────────
    BLOCKER_TYPES = {
        'hedging', 'first_person', 'no_legal_norms', 'no_postulate',
        'file_metrics_in_pleading', 'excessive_conditionality', 'underdeveloped',
        # Halucynacje — BEZWZGLEDNIE blokujace
        'hipoteza_in_pleading', 'doc_id_in_pleading',
        'internal_marker_in_pleading',
        'citation_not_in_register', 'citation_forbidden_status',
    }

    blockers = [h for h in hits if h['type'] in BLOCKER_TYPES]

    # Zlicz kategorie halucynacji
    hallucination_count = sum(1 for h in hits if h['type'] in {
        'hipoteza_in_pleading', 'doc_id_in_pleading',
        'internal_marker_in_pleading',
        'citation_not_in_register', 'citation_forbidden_status',
    })

    return {
        'pass':    not hits if strict else not blockers,
        'issues':  hits,
        'verdict': 'PRZESZŁO ✅' if (not hits if strict else not blockers)
                   else f'NIEZALICZONE ❌ ({len(hits)} problemów, {len(blockers)} blokujących)',
        'counts': {
            'hedging':        sum(1 for h in hits if h['type'] == 'hedging'),
            'schoolish':      sum(1 for h in hits if h['type'] == 'schoolish'),
            'structural':     sum(1 for h in hits if h['type'] not in {
                'hedging', 'schoolish', 'first_person',
                'hipoteza_in_pleading', 'doc_id_in_pleading',
                'internal_marker_in_pleading',
                'citation_not_in_register', 'citation_forbidden_status',
            }),
            'hallucination':  hallucination_count,
            'blockers':       len(blockers),
            'total':          len(hits),
        },
    }


def print_report(result: dict) -> None:
    w = 58
    print(f"\n{'═' * w}")
    print(f"  DANACO PLEADING LINT  →  {result['verdict']}")
    print(f"{'═' * w}")
    c = result['counts']
    print(f"  Hedging: {c['hedging']}  |  Szkolny: {c['schoolish']}  |  "
          f"Strukturalne: {c['structural']}  |  Halucynacje: {c['hallucination']}  |  "
          f"Blokujące: {c['blockers']}")
    if result['issues']:
        print(f"\n  Problemy:")
        for h in result['issues']:
            icon = '❌' if h['type'] in {
                'hedging', 'first_person', 'no_legal_norms', 'no_postulate',
                'file_metrics_in_pleading',
                'hipoteza_in_pleading', 'doc_id_in_pleading',
                'internal_marker_in_pleading',
                'citation_not_in_register', 'citation_forbidden_status',
            } else '⚠️ '
            print(f"  {icon} [{h['type']}] {h['desc'][:100]}")
    print()


if __name__ == '__main__':
    p = argparse.ArgumentParser(description='DANACO — Pleading Lint (głęboka walidacja pisma)')
    p.add_argument('path', nargs='?', help='Plik pisma (.md/.txt) lub - (stdin)')
    p.add_argument('--strict', action='store_true',
                   help='Każdy problem = niezaliczone (nie tylko blokujące)')
    p.add_argument('--register', default=None,
                   help='rejestr_orzecznictwa.json — umożliwia walidację sygnatur w piśmie')
    p.add_argument('--report', action='store_true', help='Czytelny raport zamiast JSON')
    args = p.parse_args()

    text     = load(args.path)
    register = load_json(args.register) if args.register else None
    if isinstance(register, dict):
        register = register.get('entries', register.get('register', []))

    result = lint(text, strict=args.strict, register=register)

    if args.report:
        print_report(result)
    else:
        print(json.dumps(result, ensure_ascii=False, indent=2))

    sys.exit(0 if result['pass'] else 1)
