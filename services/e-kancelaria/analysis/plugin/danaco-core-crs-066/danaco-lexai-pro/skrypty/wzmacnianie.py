#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — reconstruct.py
Silnik rekonstrukcji — obowiązkowa warstwa między analizą a pismem.

Zasada fundamentalna:
  Słabość wykryta w analizie NIE MOŻE przejść do pisma w postaci słabości nazwanej.
  Musi przejść wyłącznie po transformacji.

Przepływ:
  DIAGNOZA → REKONSTRUKCJA → KOMPILACJA → (dopiero) PACK_PISMO

Ten skrypt:
  1. Identyfikuje słabe punkty z matrycy argumentacyjnej
  2. Proponuje ścieżki rekonstrukcji per słabość
  3. Ocenia czy argument po rekonstrukcji zdradza wcześniejszą słabość
  4. Blokuje PACK_PISMO jeśli rekonstrukcja jest niekompletna
  5. Produkuje architekturę argumentacyjną (warstwy 1/2/3)

Wejście: matryca argumentacyjna (JSON z build_argument_matrix)
Wyjście: JSON z diagnozą, rekonstrukcją i architekturą argumentacyjną

Użycie:
    python skrypty/reconstruct.py matryca.json
    python skrypty/reconstruct.py matryca.json --render diagnoza
    python skrypty/reconstruct.py matryca.json --render architektura
    python skrypty/reconstruct.py matryca.json --render pack_brief
"""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path

# ── Ścieżki rekonstrukcji ─────────────────────────────────────────────────────
RECONSTRUCTION_PATHS = {
    1: {
        'name': 'KORELACJA',
        'opis': 'Argument słaby w izolacji staje się ogniwem ciągu — przeciwnik musi obalić całość',
        'trigger': lambda i: i.get('processual_strength') in ('weak', 'narrative') and len(i.get('carrier_types', [])) >= 1,
        'nowa_rola': 'wtopiony',
        'instrukcja': 'Wbuduj jako ostatnie ogniwo po mocnych faktach. Nie stawiaj osobno. Ciąg logiczny zamknięty.',
    },
    2: {
        'name': 'PRZENIESIENIE CIĘŻARU',
        'opis': 'Zamiast twierdzić słabo — zaatakuj brak dowodu po stronie przeciwnika',
        'trigger': lambda i: 'gap' in i.get('carrier_types', []) or 'opponent_gap_exploited' in i.get('carrier_types', []),
        'nowa_rola': 'oś_główna',
        'instrukcja': 'Sformułuj ofensywnie: Pozwany miał obowiązek X i nie wykazał. Milczenie jest dowodem. Art. 6 KC + art. 232 KPC.',
    },
    3: {
        'name': 'PRZEFORMUŁOWANIE TEZY',
        'opis': 'Przekształć twierdzenie pozytywne w niemożność zaprzeczenia',
        'trigger': lambda i: i.get('processual_strength') in ('weak', 'narrative') and i.get('weaknesses'),
        'nowa_rola': 'oś_główna',
        'instrukcja': 'Zmień „X jest" na „Nie może być inaczej niż X, bo [ciąg logiczny]". Usuń otwartość tezy.',
    },
    4: {
        'name': 'OSŁONA PROCEDURALNA',
        'opis': 'Chroń słaby dowód zarzutem proceduralnym który wiąże sąd',
        'trigger': lambda i: not i.get('lex_support') and i.get('processual_strength') in ('weak', 'narrative'),
        'nowa_rola': 'osłona',
        'instrukcja': 'Zarzut pominięcia wniosku dowodowego lub art. 233 § 2 KPC. Argument proceduralny chroni merytoryczny.',
    },
    5: {
        'name': 'ODWRÓCENIE PRZECIW PRZECIWNIKOWI',
        'opis': 'Słabość własna = lustrzane odbicie słabości przeciwnika',
        'trigger': lambda i: i.get('deconstruction') and i.get('processual_strength') == 'weak',
        'nowa_rola': 'oś_główna',
        'instrukcja': 'Nie broń słabości — zaatakuj symetrycznie słabość przeciwnika. Skoro on nie udowodnił B, nie może kwestionować A.',
    },
    6: {
        'name': 'WTOPIENIE W CIĄG',
        'opis': 'Argument bez siły samodzielnej — wzmacnia mocniejsze argumenty',
        'trigger': lambda i: i.get('processual_strength') == 'weak' and i.get('supporting_items'),
        'nowa_rola': 'pomocniczy',
        'instrukcja': 'Nie stawiaj jako osobnego zarzutu. Jedno zdanie w akapicie mocniejszego argumentu jako potwierdzenie.',
    },
    7: {
        'name': 'LINIA ORZECZNICZA — PRÓG NIŻSZY',
        'opis': 'Znajdź orzecznictwo obniżające próg dowodowy dla tej przesłanki',
        'trigger': lambda i: not i.get('lex_support') and i.get('processual_strength') in ('weak', 'narrative', 'mixed'),
        'nowa_rola': 'oś_główna',
        'instrukcja': 'Gate B ze skupieniem na progach: uprawdopodobnienie, domniemanie faktyczne art. 231 KPC, prima facie.',
    },
    8: {
        'name': 'SEKWENCJA LOGICZNA (ZAMKNIĘTY KRĄG)',
        'opis': 'Kilka słabych argumentów razem tworzy logicznie zamkniętą całość',
        'trigger': lambda i: i.get('processual_strength') in ('weak', 'narrative') and i.get('carrier_types'),
        'nowa_rola': 'wtopiony',
        'instrukcja': 'Zbuduj „zamknięty krąg": Pozwany musiałby jednocześnie [A] i [B] i [C]. Musi obalić wszystkie trzy.',
    },
    9: {
        'name': 'ZMIANA OSI (ARGUMENT NIESIE CO INNEGO)',
        'opis': 'Argument nie udowadnia X, ale udowadnia Y — które też jest procesowo użyteczne',
        'trigger': lambda i: i.get('processual_strength') == 'weak' and i.get('legal_relevance'),
        'nowa_rola': 'oś_główna',
        'instrukcja': 'Przepnij argument na właściwą przesłankę. Czy ten sam fakt niesie inną normę? Wiedza zamiast winy?',
    },
    10: {
        'name': 'ZACHOWANIE STRON',
        'opis': 'Brak dokumentów, ale spójny wzorzec zachowań — art. 65 § 2 KC + art. 231 KPC',
        'trigger': lambda i: 'life_logic' in i.get('carrier_types', []) or 'correlation' in i.get('carrier_types', []),
        'nowa_rola': 'oś_główna',
        'instrukcja': 'Wzorzec zachowań przez czas X bez protestu = domniemanie faktyczne. Trudniejszy do zakwestionowania niż niejednen dokument.',
    },
}

# Metajęzyk niepewności — zakaz w piśmie
METAJEZYK_PATTERNS = [
    'argument ten jest słabszy',
    'choć brak jest bezpośredniego dowodu',
    'mimo że okoliczności nie są w pełni',
    'nawet jeśli ten argument nie przekona',
    'argument może nie przejść',
    'trudno jednoznacznie',
    'nie można wykluczyć',
    'być może',
    'wydaje się',
    'można przyjąć',
]


def load(path):
    if path and path != '-':
        return json.loads(Path(path).read_text(encoding='utf-8'))
    return json.load(sys.stdin)


# ── Etap 1: DIAGNOZA ──────────────────────────────────────────────────────────

def diagnose(issues: list[dict]) -> list[dict]:
    """Szczera diagnoza słabych punktów — bez dyplomacji."""
    diagnoses = []
    for issue in issues:
        iid      = issue.get('issue_id', '?')
        label    = issue.get('issue_label', '')
        strength = issue.get('processual_strength', 'weak')
        carriers = issue.get('carrier_types', [])
        weak     = issue.get('weaknesses', [])
        no_lex   = not issue.get('lex_support')
        no_decon = not issue.get('deconstruction')

        problems = []

        if strength == 'weak':
            problems.append('Argument cienki — brak twardego nośnika dowodowego')
        if strength == 'narrative' and not issue.get('lex_support'):
            problems.append('Opiera się na logice i korelacji, bez pokrycia orzeczniczego')
        if 'own_assertion' in carriers and len(carriers) == 1:
            problems.append('Wyłącznie twierdzenie strony — sąd może potraktować jako gołosłowne')
        if weak:
            for w in weak[:3]:
                problems.append(f'Podatność: {w}')
        if no_lex and strength in ('hard', 'mixed'):
            problems.append('Brak Gate B — argument bez pokrycia orzeczniczego jest podatny na atak')
        if no_decon:
            problems.append('Brak dekonstrukcji stanowiska przeciwnika — nie wiadomo jak zaatakuje')

        severity = (
            'KRYTYCZNA' if strength == 'weak' and not carriers else
            'WYSOKA'    if strength == 'weak' or (strength == 'narrative' and no_lex) else
            'SREDNIA'   if weak or no_lex else
            'NISKA'
        )

        diagnoses.append({
            'issue_id':  iid,
            'label':     label,
            'strength':  strength,
            'severity':  severity,
            'problems':  problems,
            'needs_reconstruction': bool(problems),
        })

    return diagnoses


# ── Etap 2: REKONSTRUKCJA ─────────────────────────────────────────────────────

def reconstruct(issue: dict, diagnosis: dict) -> dict:
    """Dla każdej słabości — obowiązkowa ścieżka rekonstrukcji."""
    if not diagnosis['needs_reconstruction']:
        return {
            'issue_id':      issue.get('issue_id'),
            'label':         issue.get('issue_label'),
            'reconstructed': False,
            'reason':        'Brak słabości — argument przechodzi bez rekonstrukcji',
            'final_role':    _assign_default_role(issue),
            'final_strength': issue.get('processual_strength'),
        }

    # Wybierz ścieżki rekonstrukcji
    applicable_paths = []
    for path_id, path in RECONSTRUCTION_PATHS.items():
        try:
            if path['trigger'](issue):
                applicable_paths.append({
                    'path_id':    path_id,
                    'name':       path['name'],
                    'opis':       path['opis'],
                    'nowa_rola':  path['nowa_rola'],
                    'instrukcja': path['instrukcja'],
                })
        except Exception:
            pass

    # Priorytetyzuj ścieżki
    priority_order = ['oś_główna', 'pomocniczy', 'wtopiony', 'osłona']
    applicable_paths.sort(key=lambda p: priority_order.index(p['nowa_rola'])
                          if p['nowa_rola'] in priority_order else 99)

    primary_path = applicable_paths[0] if applicable_paths else None
    final_role   = primary_path['nowa_rola'] if primary_path else 'pominąć'

    # Sprawdź czy po rekonstrukcji argument zdradza słabość
    # (heurystyka — w pełnej implementacji: model LLM ocenia nowe sformułowanie)
    reveals_weakness = _check_reveals_weakness(issue, primary_path)

    return {
        'issue_id':         issue.get('issue_id'),
        'label':            issue.get('issue_label'),
        'reconstructed':    True,
        'original_strength': issue.get('processual_strength'),
        'diagnosis':        diagnosis['problems'][:3],
        'paths_applicable': applicable_paths[:3],
        'primary_path':     primary_path,
        'final_role':       final_role,
        'reveals_weakness': reveals_weakness,
        'argumenty_wzmocnione': not reveals_weakness and primary_path is not None,
        'block_reason': (
            'Brak ścieżki rekonstrukcji — rozważ wyeliminowanie argumentu' if not primary_path
            else 'Rekonstrukcja nadal zdradza słabość — iteruj sformułowanie' if reveals_weakness
            else None
        ),
    }


def _assign_default_role(issue: dict) -> str:
    strength = issue.get('processual_strength', 'weak')
    if strength in ('hard', 'counterattack'):
        return 'oś_główna'
    if strength == 'mixed':
        return 'pomocniczy'
    if strength == 'narrative':
        return 'wtopiony'
    return 'pominąć'


def _check_reveals_weakness(issue: dict, path: dict | None) -> bool:
    """Heurystyczna ocena czy argument po rekonstrukcji nadal zdradza słabość."""
    if not path:
        return True
    # Jeśli ścieżka to 'wtopiony' lub 'osłona' — argument z definicji nie ujawnia słabości
    # bo nie stoi samodzielnie
    if path['nowa_rola'] in ('wtopiony', 'osłona'):
        return False
    # Jeśli argument jest wyłącznie own_assertion bez korekty — nadal ryzykowny
    carriers = issue.get('carrier_types', [])
    if carriers == ['own_assertion'] and path['path_id'] not in (2, 5, 10):
        return True
    return False


# ── Etap 3: KOMPILACJA ────────────────────────────────────────────────────────

def compile_architecture(issues: list[dict], reconstructions: list[dict]) -> dict:
    """Architektura argumentacyjna — warstwy 1/2/3."""

    rec_map = {r['issue_id']: r for r in reconstructions}

    layer1_main    = []  # Osie główne — otwierają i zamykają
    layer2_support = []  # Pomocnicze — zawsze jako potwierdzenia
    layer3_shield  = []  # Osłona — chronią gdy atak
    eliminated     = []  # Wyeliminowane — nie wejdą do pisma

    for issue in issues:
        iid  = issue.get('issue_id')
        rec  = rec_map.get(iid, {})
        role = rec.get('final_role', _assign_default_role(issue))

        entry = {
            'issue_id':   iid,
            'label':      issue.get('issue_label', ''),
            'strength':   issue.get('processual_strength'),
            'role':       role,
            'path_used':  (rec.get('primary_path') or {}).get('name', '—') if rec.get('reconstructed') else '—',
            'complete':   rec.get('argumenty_wzmocnione', not rec.get('needs_reconstruction', False)),
        }

        if role == 'oś_główna' and entry['complete']:
            layer1_main.append(entry)
        elif role in ('pomocniczy', 'wtopiony') and entry['complete']:
            layer2_support.append(entry)
        elif role == 'osłona':
            layer3_shield.append(entry)
        else:
            eliminated.append({**entry, 'reason': rec.get('block_reason', 'Rekonstrukcja niekompletna')})

    # Ostrzeżenie gdy brak osi głównej
    warnings = []
    if not layer1_main:
        warnings.append('KRYTYCZNE: Brak argumentów osi głównej — pismo nie ma mocnego filaru')
    if len(layer1_main) > 5:
        warnings.append('UWAGA: Zbyt wiele osi głównych osłabia spójność — wybierz 2-3 najsilniejsze')
    if eliminated:
        warnings.append(f'{len(eliminated)} argumentów wyeliminowanych — sprawdź czy da się je wzmocnić')

    return {
        'warstwa_1_osie_glowne':    layer1_main,
        'warstwa_2_pomocnicze':     layer2_support,
        'warstwa_3_osłona':         layer3_shield,
        'wyeliminowane':            eliminated,
        'pack_pismo_clearance': 'DOPUSZCZONE' if layer1_main and not eliminated else 'WYMAGA_UWAGI',
        'warnings': warnings,
        'summary': (
            f"Osie główne: {len(layer1_main)} | "
            f"Pomocnicze: {len(layer2_support)} | "
            f"Osłona: {len(layer3_shield)} | "
            f"Wyeliminowane: {len(eliminated)}"
        ),
    }


# ── Pełny przepływ ────────────────────────────────────────────────────────────

def run_reconstruction(data: dict) -> dict:
    """Pełny przepływ: DIAGNOZA → REKONSTRUKCJA → KOMPILACJA."""
    issues = data.get('issues', [])

    # Etap 1
    diagnoses = diagnose(issues)
    diag_map  = {d['issue_id']: d for d in diagnoses}

    # Etap 2
    reconstructions = [
        reconstruct(issue, diag_map.get(issue.get('issue_id'), {'needs_reconstruction': False}))
        for issue in issues
    ]

    # Etap 3
    architecture = compile_architecture(issues, reconstructions)

    # Sprawdź metajęzyk — kontrola prewencyjna
    metajezyk_risks = []
    for r in reconstructions:
        if r.get('reveals_weakness'):
            metajezyk_risks.append(
                f"[{r['issue_id']}] Ryzyko metajęzyka — argument może zdradzać słabość w piśmie"
            )

    return {
        'diagnoses':       diagnoses,
        'reconstructions': reconstructions,
        'architecture':    architecture,
        'metajezyk_risks': metajezyk_risks,
        'pack_pismo_ready': (
            architecture['pack_pismo_clearance'] == 'DOPUSZCZONE'
            and not metajezyk_risks
        ),
        'summary': {
            'total_issues':          len(issues),
            'needs_reconstruction':  sum(1 for d in diagnoses if d['needs_reconstruction']),
            'reconstructed':         sum(1 for r in reconstructions if r.get('reconstructed')),
            'argumenty_wzmocnione': sum(1 for r in reconstructions if r.get('argumenty_wzmocnione')),
            'eliminated':            len(architecture['wyeliminowane']),
            'pack_pismo_clearance':  architecture['pack_pismo_clearance'],
        },
    }


# ── Rendery ────────────────────────────────────────────────────────────────────

def render_diagnoza(result: dict) -> str:
    lines = ['## DIAGNOZA — analiza bez litości\n']
    for d in result['diagnoses']:
        if not d['problems']:
            lines.append(f"✅ [{d['issue_id']}] {d['label']} — ZDROWY ({d['strength']})")
        else:
            lines.append(f"\n### ⚠️ [{d['issue_id']}] {d['label']} — {d['severity']}")
            for p in d['problems']:
                lines.append(f"  • {p}")
    return '\n'.join(lines)


def render_rekonstrukcja(result: dict) -> str:
    lines = ['## REKONSTRUKCJA — transformacja słabości\n']
    for r in result['reconstructions']:
        if not r.get('reconstructed'):
            lines.append(f"✅ [{r['issue_id']}] {r['label']} — bez rekonstrukcji")
            continue
        complete = r.get('argumenty_wzmocnione', False)
        icon = '✅' if complete else '❌'
        lines += [
            f"\n### {icon} [{r['issue_id']}] {r['label']}",
            f"  Diagnoza: {'; '.join(r.get('diagnosis', [])[:2])}",
        ]
        pp = r.get('primary_path')
        if pp:
            lines += [
                f"  Ścieżka: [{pp['path_id']}] {pp['name']}",
                f"  Instrukcja: {pp['instrukcja']}",
                f"  Rola w piśmie: **{r['final_role']}**",
            ]
        if r.get('block_reason'):
            lines.append(f"  ⛔ BLOKADA: {r['block_reason']}")
    return '\n'.join(lines)


def render_architektura(result: dict) -> str:
    arch  = result['architecture']
    lines = [
        f"## ARCHITEKTURA ARGUMENTACYJNA",
        f"{arch['summary']}  |  Pismo: {arch['pack_pismo_clearance']}\n",
        "### WARSTWA 1 — Osie główne (otwierają i zamykają uzasadnienie)",
    ]
    for e in arch['warstwa_1_osie_glowne']:
        lines.append(f"  🔴 [{e['issue_id']}] {e['label']} | {e['strength']} → {e['path_used']}")
    lines.append("\n### WARSTWA 2 — Pomocnicze (zawsze jako potwierdzenia w akapitach osi głównych)")
    for e in arch['warstwa_2_pomocnicze']:
        lines.append(f"  🟡 [{e['issue_id']}] {e['label']} | {e['path_used']}")
    lines.append("\n### WARSTWA 3 — Osłona (chronią gdy atak)")
    for e in arch['warstwa_3_osłona']:
        lines.append(f"  🔵 [{e['issue_id']}] {e['label']}")
    if arch['wyeliminowane']:
        lines.append("\n### ⛔ WYELIMINOWANE")
        for e in arch['wyeliminowane']:
            lines.append(f"  ✗ [{e['issue_id']}] {e['label']} — {e.get('reason', '?')}")
    if arch['warnings']:
        lines.append("\n### Ostrzeżenia")
        for w in arch['warnings']:
            lines.append(f"  ⚠️ {w}")
    return '\n'.join(lines)


def render_pack_brief(result: dict) -> str:
    """Brief dla PACK_PISMO — co i jak pisać, bez metajęzyka."""
    arch  = result['architecture']
    lines = [
        "## BRIEF PACK_PISMO — instrukcja dla pisma\n",
        "**Zasada:** Żaden z poniższych argumentów nie ujawnia w piśmie wcześniejszej słabości.",
        "Każdy jest przedstawiony jako element zwartej, pewnej konstrukcji.\n",
        "---",
        "### KOLEJNOŚĆ W UZASADNIENIU",
    ]
    order = 1
    for e in arch['warstwa_1_osie_glowne']:
        lines.append(f"  {order}. **[OŚ]** [{e['issue_id']}] {e['label']}")
        lines.append(f"     → Akapit narracyjny: teza stanowcza + fakt + norma/orzecznictwo + skutek")
        order += 1
    for e in arch['warstwa_2_pomocnicze']:
        lines.append(f"  {order}. **[WTOPIONYY]** [{e['issue_id']}] {e['label']}")
        lines.append(f"     → Jedno zdanie jako potwierdzenie poprzedniego akapitu — bez nagłówka")
        order += 1
    for e in arch['warstwa_3_osłona']:
        lines.append(f"  {order}. **[OSŁONA]** [{e['issue_id']}] {e['label']}")
        lines.append(f"     → Osobny akapit — zarzut proceduralny / odwrócenie ciężaru")
        order += 1

    lines += [
        "\n---",
        "### ZAKAZY BEZWZGLĘDNE W PIŚMIE",
    ]
    for marker in METAJEZYK_PATTERNS[:6]:
        lines.append(f"  ZAKAZ: {marker}...")

    if result['metajezyk_risks']:
        lines.append("\n### ⚠️ RYZYKA METAJĘZYKA — sprawdź przed oddaniem")
        for r in result['metajezyk_risks']:
            lines.append(f"  {r}")

    return '\n'.join(lines)


# ── CLI ────────────────────────────────────────────────────────────────────────

if __name__ == '__main__':
    p = argparse.ArgumentParser(
        description='DANACO — Silnik Rekonstrukcji (DIAGNOZA → REKONSTRUKCJA → KOMPILACJA)'
    )
    p.add_argument('path', nargs='?', default=None, help='matryca.json lub - (stdin)')
    p.add_argument('--render', choices=['diagnoza', 'rekonstrukcja', 'architektura', 'pack_brief'],
                   help='Renderuj wybrany etap')
    args = p.parse_args()

    data   = load(args.path)
    result = run_reconstruction(data)

    if args.render == 'diagnoza':
        print(render_diagnoza(result))
    elif args.render == 'rekonstrukcja':
        print(render_rekonstrukcja(result))
    elif args.render == 'architektura':
        print(render_architektura(result))
    elif args.render == 'pack_brief':
        print(render_pack_brief(result))
    else:
        print(json.dumps(result, ensure_ascii=False, indent=2))

    sys.exit(0 if result['pack_pismo_ready'] else 1)
