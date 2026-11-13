#!/usr/bin/env python3
"""
Danaco LexAI Pro — workflow.py
Router etapów ekosystemu. Wymusza przebieg pracy.

Zasada operacyjna:
- LLM wywołuje workflow.py żeby dowiedzieć się "gdzie jestem" i "co dalej".
- Workflow czyta vault i decyduje który moduł wskazać.
- Każdy moduł kończy zapisem do vault (DanacoIndex) — bez tego workflow nie pozwoli iść dalej.

Trzy podstawowe komendy:
  status           — pokaż gdzie jesteś w pracy nad sprawą
  next             — wskaż następny moduł do wczytania (instrukcja + skrypt)
  list-projects    — wszystkie sprawy w lokalnym vault

Łańcuch: BRIEF → COMPAS → RATIO → DRAFT → AUDIT
        (start)  (akta)   (analiza) (pismo) (kontrola jakości)

Każdy etap ma ścisłe kryterium ukończenia weryfikowane przez DanacoIndex.
"""

import sys
import json
from pathlib import Path

ENGINE_ROOT = Path(__file__).parent
sys.path.insert(0, str(ENGINE_ROOT))
sys.path.insert(0, str(ENGINE_ROOT / 'skrypty'))

from danaco_index.index import DanacoIndex, audyt_aktualny
import persystencja as _p


# Mapa etapów → następny moduł
ETAPY = {
    'START': {
        'modul': 'DanacoBrief',
        'instrukcja': 'danaco_brief/instrukcja.md',
        'skrypt': 'danaco_brief/brief.py',
        'opis': 'Wywiad o sprawie, ustalenie reżimu i trybu pracy',
    },
    'BRIEF_OK': {
        'modul': 'DanacoProc',
        'instrukcja': 'danaco_proc/instrukcja.md',
        'skrypt': 'danaco_proc/proc.py',
        'opis': 'Walidator procedury (warstwa 1 diagnostyki) — właściwość, dopuszczalność środka',
    },
    'PROC_OK': {
        'modul': 'DanacoCompas',
        'instrukcja': 'danaco_compas/instrukcja.md',
        'skrypt': 'danaco_compas/compas.py',
        'opis': 'Mapowanie akt — inwentaryzacja, COVERAGE, oś chronologiczna',
    },
    'COMPAS_OK': {
        'modul': 'DanacoRatio',
        'instrukcja': 'danaco_ratio/instrukcja.md',
        'skrypt': 'danaco_ratio/ratio.py',
        'opis': 'Analiza prawna — subsumpcja, weryfikacja, PVP A/B/C, ryzyka',
    },
    'RATIO_OK': {
        'modul': 'DanacoDraft',
        'instrukcja': 'danaco_draft/instrukcja.md',
        'skrypt': 'danaco_draft/draft.py',
        'opis': (
            'Kompilacja pisma procesowego. Opcjonalnie: między Ratio a Draft '
            'uruchom DanacoContra (czerwony zespół) — zwłaszcza dla apelacji, '
            'kasacji, skarg WSA i pism do SN.'
        ),
        'opcjonalne_etapy': ['DanacoContra'],
    },
    'DRAFT_OK': {
        'modul': 'DanacoAudit',
        'instrukcja': 'danaco_audit/instrukcja.md',
        'skrypt': 'danaco_audit/audit.py',
        'opis': 'Kontrole jakości Gate 0–6 + system blokad',
    },
    'AUDIT_OK': {
        'modul': '— PISMO GOTOWE —',
        'instrukcja': '',
        'skrypt': '',
        'opis': (
            'Pismo gotowe do złożenia. Opcjonalne etapy uzupełniające: '
            'DanacoStrategia (plan długoterminowy), DanacoMowa (przesłuchania '
            'i mowa końcowa), DanacoEgzekucja (po prawomocnym wyroku — '
            'klauzula wykonalności i wniosek do komornika).'
        ),
        'opcjonalne_etapy': ['DanacoStrategia', 'DanacoMowa', 'DanacoEgzekucja'],
    },
}


# Opcjonalne moduły rozszerzające pipeline — niezależnie wywoływalne CLI.
# Workflow.py oferuje routing do nich, ale nie blokują głównego pipeline.
ETAPY_OPCJONALNE = {
    'DanacoContra': {
        'modul': 'DanacoContra',
        'instrukcja': '— (brak instrukcja.md, użyj docstring contra.py)',
        'skrypt': 'danaco_contra/contra.py',
        'opis': (
            'Czerwony zespół — macierz kontrargumentów (po stronie przeciwnika) '
            'do każdej subsumpcji. Wzmacnia obronę przed atakiem drugiej strony.'
        ),
        'wymaga_etapu': 'RATIO_OK',
        'rekomendowany_dla': ['apelacja', 'skarga_kasacyjna', 'kasacja',
                              'skarga_wsa', 'sprzeciw'],
    },
    'DanacoStrategia': {
        'modul': 'DanacoStrategia',
        'instrukcja': '— (brak instrukcja.md, użyj docstring strategia.py)',
        'skrypt': 'danaco_strategia/strategia.py',
        'opis': (
            'Plan długoterminowy sprawy: lista pism w cyklu, mapa decyzyjna, '
            'kosztorys (UKSC + taksy adwokackie + biegli), timeline klienta.'
        ),
        'wymaga_etapu': 'BRIEF_OK',  # może być wywoływany od Brief — klient '
                                       # już chce wiedzieć "ile to potrwa i kosztuje"
    },
    'DanacoMowa': {
        'modul': 'DanacoMowa',
        'instrukcja': '— (brak instrukcja.md, użyj docstring mowa.py)',
        'skrypt': 'danaco_mowa/mowa.py',
        'opis': (
            'Plan przesłuchań (własny ↔ obcy świadek), mowa końcowa (5 sekcji), '
            'anti-cross własnego świadka (briefing zasad + przewidywane pytania).'
        ),
        'wymaga_etapu': 'COMPAS_OK',  # potrzebne dokumenty + entity tracking
    },
    'DanacoEgzekucja': {
        'modul': 'DanacoEgzekucja',
        'instrukcja': '— (brak instrukcja.md, użyj docstring egzekucja.py)',
        'skrypt': 'danaco_egzekucja/egzekucja.py',
        'opis': (
            'Po prawomocnym wyroku: klauzula wykonalności, wniosek egzekucyjny '
            'do komornika (6 sposobów), skarga 767 KPC, kalkulator opłaty komorniczej.'
        ),
        'wymaga_etapu': 'AUDIT_OK',
    },
}


def detect_etap(state: dict) -> str:
    """Wykrywa aktualny etap na podstawie zapisanych komponentów stanu."""
    # Sprawdzaj od najpóźniejszego do najwcześniejszego
    if audyt_aktualny(state):
        return 'AUDIT_OK'
    if state.get('draft_pisma'):
        return 'DRAFT_OK'
    if state.get('rekomendacja_strategiczna') and state.get('strategia_zatwierdzona'):
        return 'RATIO_OK'
    if 'dokumenty' in state and state.get('dokumenty', {}).get('lista'):
        return 'COMPAS_OK'
    # PROC_OK — wykonano walidację procedury (8.3.5+)
    if state.get('proc_wynik') and state['proc_wynik'].get('ok'):
        return 'PROC_OK'
    if 'naglowek_sprawy' in state and state.get('naglowek_sprawy', {}).get('sygnatura'):
        return 'BRIEF_OK'
    return 'START'


# ─── EMERGENCY fast-path (sesja „EMERGENCY fast-path w workflow”, Danaco LexAI Pro 8.3.10) ────────────────────────────────────────

# Skrócona ścieżka dla terminów <48h: pomija DanacoStrategia (Strategia długoterminowa)
# i DanacoMowa (przesłuchania i mowa końcowa). Skupia się na minimum: Brief → Proc → Compas → Ratio → Draft → Audit
EMERGENCY_ETAPY = {
    'START': 'BRIEF',
    'BRIEF_OK': 'PROC',
    'PROC_OK': 'RATIO_FAST',  # Pomijamy pełen Compas — minimalne mapowanie akt
    'RATIO_FAST_OK': 'DRAFT',
    'DRAFT_OK': 'AUDIT_FAST',  # Tylko Gate 0-2 (krytyczne), pomijamy rozszerzoną listę
    'AUDIT_FAST_OK': 'GOTOWE',
}

EMERGENCY_KOMUNIKAT_OSTRZEZENIE = (
    "🚨 TRYB EMERGENCY (termin <48h): pomijamy DanacoStrategia (sesja „DanacoStrategia: plan długoterminowy sprawy”, Danaco LexAI Pro 8.3.8) i DanacoMowa (sesja „DanacoMowa: plan przesłuchań i mowa końcowa”, Danaco LexAI Pro 8.3.9). "
    "DanacoCompas okrojony do minimum (mapowanie akt bez pełnych korelacji). "
    "DanacoAudit ograniczony do Gate 0-2 (krytyczne walidatory). "
    "Po zamknięciu sprawy zaleca się sesję uzupełniającą w trybie REGULAR."
)


def is_tryb_emergency(naglowek: dict) -> bool:
    """Sprawdza czy sprawa jest w trybie EMERGENCY."""
    tryb = (naglowek.get('tryb_pracy') or '').upper()
    return tryb == 'EMERGENCY'


def cmd_status(args) -> int:
    """Pokazuje status sprawy."""
    if not args.sygnatura:
        print("✗ Brak sygnatury. Użyj --sygnatura \"II K 1329/24\"", file=sys.stderr)
        return 2
    
    idx = DanacoIndex(args.root, args.sygnatura)
    try:
        state = idx.load_all()
    except Exception:
        print(f"sygnatura:    {args.sygnatura}")
        print(f"etap:         START (vault nie istnieje — najpierw uruchom DanacoBrief)")
        print(f"następny:     {ETAPY['START']['modul']} → {ETAPY['START']['instrukcja']}")
        return 0
    
    etap = detect_etap(state)
    nastepny = ETAPY.get(etap, ETAPY['START'])
    
    naglowek = state.get('naglowek_sprawy', {})
    print(f"sygnatura:    {args.sygnatura}")
    print(f"reżim:        {naglowek.get('rezim', '?')}")
    print(f"rola:         {naglowek.get('rola_strony', '?')}")
    print(f"tryb:         {naglowek.get('tryb_pracy', '?')}")
    print(f"cel:          {naglowek.get('cel_procesowy', '?')[:80]}")
    print(f"")
    
    # Banner EMERGENCY — widoczne ostrzeżenie
    if is_tryb_emergency(naglowek):
        print("=" * 70)
        print(EMERGENCY_KOMUNIKAT_OSTRZEZENIE)
        print("=" * 70)
        print(f"")
    
    print(f"etap:         {etap}")
    print(f"następny:     {nastepny['modul']}")
    print(f"  instrukcja: {nastepny['instrukcja']}")
    print(f"  skrypt:     {nastepny['skrypt']}")
    print(f"  opis:       {nastepny['opis']}")
    
    if 'dokumenty' in state:
        d = state['dokumenty']
        print(f"")
        print(f"dokumenty:    {d.get('liczba', 0)} (RDZEŃ: {d.get('liczba_rdzen', 0)}, TŁO: {d.get('liczba_tlo', 0)})")
    
    return 0


def cmd_next(args) -> int:
    """Wskazuje następny moduł do wczytania."""
    if not args.sygnatura:
        # Brak sygnatury = start od zera
        nastepny = ETAPY['START']
        print(json.dumps({
            'etap': 'START',
            'modul': nastepny['modul'],
            'instrukcja': nastepny['instrukcja'],
            'skrypt': nastepny['skrypt'],
            'opis': nastepny['opis'],
            'komunikat': (
                "Brak sygnatury — to nowa sprawa. "
                f"Wczytaj {nastepny['instrukcja']} i wywołaj {nastepny['skrypt']}."
            ),
        }, ensure_ascii=False, indent=2))
        return 0
    
    idx = DanacoIndex(args.root, args.sygnatura)
    try:
        state = idx.load_all()
    except Exception:
        nastepny = ETAPY['START']
        print(json.dumps({
            'etap': 'START',
            'modul': nastepny['modul'],
            'instrukcja': nastepny['instrukcja'],
            'skrypt': nastepny['skrypt'],
            'opis': nastepny['opis'],
            'komunikat': f"Vault dla {args.sygnatura} nie istnieje. Najpierw DanacoBrief.",
        }, ensure_ascii=False, indent=2))
        return 0
    
    etap = detect_etap(state)
    nastepny = ETAPY.get(etap, ETAPY['START'])
    
    odpowiedz = {
        'sygnatura': args.sygnatura,
        'aktualny_etap': etap,
        'modul': nastepny['modul'],
        'instrukcja': nastepny['instrukcja'],
        'skrypt': nastepny['skrypt'],
        'opis': nastepny['opis'],
        'komunikat': (
            f"Aktualny etap: {etap}. "
            f"Następny krok: wczytaj {nastepny['instrukcja']} i wywołaj {nastepny['skrypt']}."
        ),
    }
    
    print(json.dumps(odpowiedz, ensure_ascii=False, indent=2))
    return 0


def cmd_list_projects(args) -> int:
    """Lista wszystkich spraw w lokalnym vault."""
    projekty = _p.list_projects(args.root)
    if not projekty:
        print(f"Brak spraw w {args.root}")
        return 0
    print(f"Sprawy w {args.root}:")
    for p in projekty:
        print(f"  - {p.get('sygnatura', '?')}  ({p.get('katalog', '?')})")
    return 0


def cmd_dashboard(args) -> int:
    """
    Dashboard CLI (sesja „Dashboard CLI + wersjonowanie pism”, Danaco LexAI Pro 8.3.12): zbiorczy widok wszystkich spraw w vault.

    Pokazuje per sprawa:
    - sygnatura, reżim, etap, tryb_pracy
    - flaga EMERGENCY (czerwony banner)
    - liczba dokumentów
    - liczba pism w wersjonowaniu (wersji draftów)
    - ostatnia aktualizacja
    """
    import os
    projekty = _p.list_projects(args.root)
    if not projekty:
        print(f"Brak spraw w {args.root}")
        return 0

    print("=" * 100)
    print(f"DANACO CORE CRS DASHBOARD — {len(projekty)} spraw")
    print("=" * 100)
    print(f"{'SYGNATURA':<24} {'REŻIM':<14} {'ETAP':<14} {'TRYB':<12} {'PISM':<6} {'AKTUALIZACJA'}")
    print("-" * 100)

    pelne_dane = []
    for p in projekty:
        sygnatura = p.get('sygnatura', '?')
        try:
            idx = DanacoIndex(args.root, sygnatura)
            state = idx.load_all()
        except Exception:
            print(f"{sygnatura:<24} {'?':<14} {'BŁĄD':<14}")
            continue

        naglowek = state.get('naglowek_sprawy', {})
        rezim = (naglowek.get('rezim') or '?')[:12]
        tryb = (naglowek.get('tryb_pracy') or '?')[:10]
        etap = detect_etap(state)
        is_emergency = is_tryb_emergency(naglowek)

        # Liczba wersji draftu
        wersji_draftow = len(idx.list_wersje_pism())

        # Aktualizacja — mtime vault
        try:
            mtime = idx.danaco_path.parent.stat().st_mtime
            from datetime import datetime as _dt
            aktualizacja = _dt.fromtimestamp(mtime).strftime('%Y-%m-%d %H:%M')
        except Exception:
            aktualizacja = '?'

        marker = ' 🚨' if is_emergency else ''
        print(f"{sygnatura:<24} {rezim:<14} {etap:<14} {tryb:<12} {wersji_draftow:<6} {aktualizacja}{marker}")
        pelne_dane.append({
            'sygnatura': sygnatura, 'etap': etap, 'tryb': tryb,
            'is_emergency': is_emergency, 'wersji': wersji_draftow,
        })

    print("-" * 100)
    em_count = sum(1 for d in pelne_dane if d['is_emergency'])
    if em_count:
        print(f"🚨 EMERGENCY: {em_count} sprawa/y wymaga(ją) priorytetu (termin <48h)")

    return 0


def cmd_versions(args) -> int:
    """
    Listuje wersje pism dla danej sprawy (sesja „Dashboard CLI + wersjonowanie pism”, Danaco LexAI Pro 8.3.12).
    Wersje przechowywane w {root}/{katalog}/pisma/v{N}/draft.json
    """
    if not args.sygnatura:
        print("✗ Brak sygnatury", file=sys.stderr)
        return 2

    try:
        idx = DanacoIndex(args.root, args.sygnatura)
    except Exception as e:
        print(f"✗ Sprawa nie istnieje: {e}", file=sys.stderr)
        return 1

    pisma_dir = idx.danaco_path.parent / 'pisma'

    if not pisma_dir.exists():
        print(f"Brak wersji pism dla sprawy {args.sygnatura}.")
        print(f"Wersje będą tworzone w: {pisma_dir}")
        return 0

    wersje = sorted(pisma_dir.glob('v*'), key=lambda p: p.name)
    print(f"Sprawa {args.sygnatura}:")
    print(f"Lokalizacja: {pisma_dir}")
    print(f"Wersji: {len(wersje)}")
    for w in wersje:
        if not w.is_dir():
            continue
        # Próbuj wczytać profil_pisma
        draft_json = w / 'draft.json'
        profil = '?'
        data_kompilacji = '?'
        if draft_json.exists():
            import json as _j
            try:
                d = _j.loads(draft_json.read_text(encoding='utf-8'))
                profil = d.get('profil_pisma', '?')
                data_kompilacji = d.get('data_kompilacji', '?')[:16]
            except Exception:
                pass
        print(f"  {w.name:<6} profil={profil:<25} data={data_kompilacji}")

    return 0


def cmd_optional(args) -> int:
    """
    Listuje opcjonalne moduły rozszerzające dla bieżącej sprawy (DanacoStrategia, DanacoMowa i DanacoEgzekucja po AUDIT_OK; DanacoContra jako opcjonalny etap między Ratio a Draft).

    Pokazuje per moduł:
    - czy spełnia wymóg etapu (np. DanacoEgzekucja wymaga AUDIT_OK)
    - dlaczego rekomendowany (np. Contra dla apelacji)
    - jak wywołać CLI

    Bez --sygnatury: listuje wszystkie opcjonalne moduły z opisami.
    """
    if not args.sygnatura:
        # Bez sygnatury — pełen katalog opcjonalnych modułów
        print("Opcjonalne moduły rozszerzające pipeline Danaco LexAI Pro:")
        print()
        for nazwa, info in ETAPY_OPCJONALNE.items():
            print(f"  {nazwa}")
            print(f"    Skrypt:        {info['skrypt']}")
            print(f"    Wymaga etapu:  {info['wymaga_etapu']}")
            if info.get('rekomendowany_dla'):
                print(f"    Rekomendowany: {', '.join(info['rekomendowany_dla'])}")
            print(f"    Opis:          {info['opis']}")
            print()
        return 0

    # Z sygnaturą — kontekst sprawy
    idx = DanacoIndex(args.root, args.sygnatura)
    try:
        state = idx.load_all()
    except Exception:
        print(f"✗ Vault dla {args.sygnatura} nie istnieje. Najpierw DanacoBrief.",
              file=sys.stderr)
        return 1

    aktualny_etap = detect_etap(state)
    naglowek = state.get('naglowek_sprawy', {})
    profil_pisma = ((state.get('draft_pisma') or {}).get('profil_pisma') or
                    naglowek.get('profil_pisma', '')).lower()

    # Hierarchia etapów (do oceny "spełnia wymóg")
    POZIOM_ETAPU = {
        'START': 0, 'BRIEF_OK': 1, 'PROC_OK': 2, 'COMPAS_OK': 3,
        'RATIO_OK': 4, 'DRAFT_OK': 5, 'AUDIT_OK': 6,
    }
    poziom_aktualny = POZIOM_ETAPU.get(aktualny_etap, 0)

    print(f"Sprawa: {args.sygnatura}")
    print(f"Aktualny etap: {aktualny_etap}")
    print(f"Profil pisma: {profil_pisma or '(nieustalony)'}")
    print()
    print("Opcjonalne moduły rozszerzające:")
    print()

    for nazwa, info in ETAPY_OPCJONALNE.items():
        wymagany_etap = info['wymaga_etapu']
        poziom_wymagany = POZIOM_ETAPU.get(wymagany_etap, 0)
        spelnia = poziom_aktualny >= poziom_wymagany

        rekomendacja = ''
        if info.get('rekomendowany_dla') and profil_pisma in info['rekomendowany_dla']:
            rekomendacja = ' ⭐ REKOMENDOWANY (profil pisma)'

        status = '✓ dostępny' if spelnia else f'✗ wymaga etapu {wymagany_etap}'
        print(f"  {nazwa}: {status}{rekomendacja}")
        print(f"    {info['opis']}")
        if spelnia:
            print(f"    Wywołanie: python3 {info['skrypt']} --root {args.root} --sygnatura \"{args.sygnatura}\"")
        print()

    return 0


def main():
    import argparse
    ap = argparse.ArgumentParser(
        prog='workflow.py',
        description='Danaco LexAI Pro — router etapów',
    )
    ap.add_argument('--root', default='/mnt/user-data/dane', help='Katalog danych (vault)')
    
    sub = ap.add_subparsers(dest='cmd', required=True)
    
    p_status = sub.add_parser('status', help='Status pracy nad sprawą')
    p_status.add_argument('--sygnatura', help='Sygnatura sprawy')
    
    p_next = sub.add_parser('next', help='Wskaż następny moduł')
    p_next.add_argument('--sygnatura', help='Sygnatura (gdy brak — wskaże DanacoBrief)')
    
    sub.add_parser('list-projects', help='Lista spraw w vault')
    
    sub.add_parser('dashboard', help='Dashboard zbiorczy wszystkich spraw (sesja „Dashboard CLI + wersjonowanie pism”, Danaco LexAI Pro 8.3.12)')
    
    p_versions = sub.add_parser('versions', help='Lista wersji pism dla sprawy (sesja „Dashboard CLI + wersjonowanie pism”, Danaco LexAI Pro 8.3.12)')
    p_versions.add_argument('--sygnatura', required=True, help='Sygnatura sprawy')

    p_optional = sub.add_parser('optional',
                                help='Opcjonalne moduły rozszerzające (Contra/Strategia/Mowa/Egzekucja)')
    p_optional.add_argument('--sygnatura',
                            help='Sygnatura sprawy (gdy podana — kontekst dostępności)')

    args = ap.parse_args()

    cmds = {
        'status': cmd_status,
        'next': cmd_next,
        'list-projects': cmd_list_projects,
        'dashboard': cmd_dashboard,
        'versions': cmd_versions,
        'optional': cmd_optional,
    }
    return cmds[args.cmd](args)


if __name__ == '__main__':
    sys.exit(main())
