#!/usr/bin/env python3
"""
DocxBridge — adapter między DanacoDraft a Danaco Docx MCP.

DanacoDraft produkuje strukturę vault z polami `komparycja`, `petitum`, `uzasadnienie`.
Danaco Docx (server.py + generator.py) oczekuje innego schematu (`sad.nazwa`, ...).

Ten moduł mapuje jeden na drugi i wywołuje generator z szablonem A-J
(pismo_procesowe.docx) zamiast prostej logiki python-docx wbudowanej w DanacoDraft.

Użycie z DanacoDraft (flag --uzyj-docx-mcp):
    from danaco_draft.docx_bridge import generuj_przez_docx_mcp
    sciezka = generuj_przez_docx_mcp(vault_state, output_dir)

Wymaga że danaco-tools/danaco-docx/ jest dostępne w sys.path.
"""

import re
import sys
from datetime import datetime
from pathlib import Path
from typing import Optional


# Mapowanie profili DanacoDraft → typy pism Danaco Docx
PROFILE_TO_TYP = {
    'pozew': 'pozew',
    'apelacja': 'apelacja',
    'zazalenie': 'zażalenie',
    'skarga_kasacyjna': 'skarga kasacyjna',
    'skarga_wsa': 'skarga',
    'odpowiedz_na_pozew': 'odpowiedź',
    'sprzeciw': 'sprzeciw',
    'wniosek': 'wniosek',
    'odwolanie': 'odwołanie',
    'subsydiarny_akt_oskarzenia': 'prywatny akt oskarżenia',
    'oswiadczenie': 'pismo procesowe',
}


def _znajdz_docx_module() -> Optional[Path]:
    """Lokalizuje katalog danaco-tools/danaco-docx/ — ścieżki względne (portable).
    
    docx_bridge.py jest w: <root>/danaco-lexai-pro/danaco_draft/docx_bridge.py
    docx jest w:           <root>/danaco-tools/danaco-docx/
    """
    _THIS = Path(__file__).resolve()
    _ROOT = _THIS.parents[2]  # <root>
    
    kandydaci = [
        _ROOT / 'danaco-tools' / 'danaco-docx',
        # Fallback: instalacja standardowa Anthropic
        Path('/mnt/skills/user/danaco-core-crs/danaco-tools/danaco-docx'),
    ]
    for k in kandydaci:
        if k.exists() and (k / 'generator.py').exists():
            return k
    return None


def parsuj_strony(strony_text: str, rezim: str = 'cywilny') -> dict:
    """
    Wyciąga z tekstu komparycji.strony imię/nazwisko strony przeciwnej.

    Wzorzec rozpoznawania jest dynamicznie generowany na podstawie reżimu —
    dla `karny` szuka 'Oskarżony', 'Obwiniony', 'Skazany', dla `administracyjny`
    szuka 'Organ', dla `podatkowy` szuka 'Organ podatkowy', etc.

    Format Briefa: "Oskarżony: NN" lub "Powód: NN, Pozwany: XX"

    Args:
        strony_text: tekst z komparycji.strony
        rezim: reżim prawny (cywilny|karny|administracyjny|podatkowy|...)
    """
    wynik = {'imie_nazwisko': '', 'adres': '', 'kod_miasto': '',
             'dane_identyfikacyjne': ''}
    if not strony_text:
        return wynik

    # Importuj role_stron — dynamiczna ścieżka
    try:
        SILNIK_ROOT = Path(__file__).resolve().parents[1]
        if str(SILNIK_ROOT) not in sys.path:
            sys.path.insert(0, str(SILNIK_ROOT))
        from danaco_wspolne.role_stron import regex_strony_pasywnej_dla_rezimu
        wzorzec_role = regex_strony_pasywnej_dla_rezimu(rezim)
    except Exception:
        # Fallback — stary wzorzec
        wzorzec_role = (r'(?:Pozwany|Oskarżyciel|Pozwana|Oskarżony|Obwiniony'
                        r'|Skarżący|Organ|Strona przeciwna)')

    pattern = wzorzec_role + r':\s*([^,;\n]+)'
    m = re.search(pattern, strony_text, re.IGNORECASE)
    if m:
        wynik['imie_nazwisko'] = m.group(1).strip()
    else:
        # Fallback — pierwsza nazwa po znaku ":"
        m2 = re.search(r':\s*([^,;\n]+)', strony_text)
        if m2:
            wynik['imie_nazwisko'] = m2.group(1).strip()
    return wynik


def parsuj_sad(sad_text: str) -> dict:
    """
    Rozdziela "Sąd Okręgowy w Bielsku-Białej, VII Wydz. Karny Odwoławczy"
    na nazwa + wydział.
    """
    wynik = {'nazwa': '', 'wydzial': '', 'adres_ulica': '', 'adres_miasto': ''}
    if not sad_text:
        return wynik
    czesci = [c.strip() for c in sad_text.split(',', 1)]
    wynik['nazwa'] = czesci[0]
    if len(czesci) > 1:
        wynik['wydzial'] = czesci[1]
    return wynik


def mapuj_vault_na_schemat_docx(vault: dict) -> dict:
    """
    Tłumaczy vault.draft_pisma + naglowek_sprawy na schemat Danaco Docx.
    
    Args:
        vault: Pełen stan_sprawy.json załadowany przez DanacoIndex.
    
    Returns:
        Dict zgodny ze schematem `dane` oczekiwanym przez docx_create_pismo().
    """
    naglowek = vault.get('naglowek_sprawy', {})
    draft = vault.get('draft_pisma', {})
    komparycja = draft.get('komparycja', {})

    profil = draft.get('profil_pisma', '')
    typ_pisma = PROFILE_TO_TYP.get(profil, 'pismo procesowe')

    # Reżim — z naglowek_sprawy (DanacoBrief), domyślnie 'cywilny'
    rezim = (naglowek.get('rezim') or 'cywilny').lower().strip()

    # Sąd
    sad = parsuj_sad(komparycja.get('oznaczenie_sadu', '') or naglowek.get('sad_organ', ''))

    # Strona przeciwna — parsing dynamiczny per reżim
    pozwany = parsuj_strony(
        komparycja.get('strony', '') or naglowek.get('strona_przeciwna', ''),
        rezim=rezim,
    )

    # Role per reżim — przekazujemy do generatora
    try:
        SILNIK_ROOT = Path(__file__).resolve().parents[1]
        if str(SILNIK_ROOT) not in sys.path:
            sys.path.insert(0, str(SILNIK_ROOT))
        from danaco_wspolne.role_stron import naglowki_dla_rezimu
        role_per_rezim = naglowki_dla_rezimu(rezim)
    except Exception:
        role_per_rezim = {'aktywna': 'POWÓD', 'pasywna': 'POZWANY'}
    
    # Petitum — DanacoDraft ma listę {tresc}, Docx oczekuje string
    petitum_lista = draft.get('petitum', [])
    if isinstance(petitum_lista, list):
        petitum_str = '\n'.join(
            f"{i+1}. {p.get('tresc', p) if isinstance(p, dict) else p}"
            for i, p in enumerate(petitum_lista)
        )
    else:
        petitum_str = str(petitum_lista)
    
    # Uzasadnienie — DanacoDraft ma {tytul, tresc}, Docx oczekuje też {tytul, tresc} (zgodne!)
    uzasadnienie = draft.get('uzasadnienie', [])
    
    # Załączniki
    zalaczniki = draft.get('zalaczniki', [])
    
    return {
        'typ_pisma': typ_pisma,
        'data': datetime.now().date().isoformat(),
        'sygnatura': komparycja.get('sygnatura', '') or naglowek.get('sygnatura', ''),
        'rezim': rezim,
        'role': role_per_rezim,  # {'aktywna': 'OSKARŻYCIEL', 'pasywna': 'OSKARŻONY'}
        'sad': sad,
        'pozwany': pozwany,
        'petitum': petitum_str,
        'uzasadnienie': uzasadnienie,
        'zalaczniki': zalaczniki,
    }


def generuj_przez_docx_mcp(
    vault: dict,
    output_path: Path,
) -> Optional[Path]:
    """
    Generuje DOCX przez Danaco Docx generator.py (z szablonem A-J),
    nie przez logikę wbudowaną w DanacoDraft.
    
    Args:
        vault: Pełen stan_sprawy.json
        output_path: Ścieżka docelowa pliku DOCX
    
    Returns:
        Path do wygenerowanego pliku, lub None jeśli moduł niedostępny.
    """
    docx_dir = _znajdz_docx_module()
    if docx_dir is None:
        return None
    
    # Importuj jako pakiet — obejście relative imports w generator.py
    import importlib
    import importlib.util
    
    pakiet_dir = docx_dir.parent  # /mnt/skills/user/danaco-core-crs/danaco-tools/
    sys.path.insert(0, str(pakiet_dir))
    
    try:
        # Załaduj jako pełny pakiet "danaco-docx" → ale dash w nazwie blokuje import
        # Workaround: utwórz dynamiczny moduł "danaco_docx_pkg" i wpiszmy podmodule
        nazwa_pakietu = "danaco_docx_pkg"
        spec = importlib.util.spec_from_file_location(
            nazwa_pakietu,
            docx_dir / "__init__.py",
            submodule_search_locations=[str(docx_dir)],
        )
        if spec is None or spec.loader is None:
            print(f"[DocxBridge] Nie można utworzyć spec dla pakietu", file=sys.stderr)
            return None
        pkg = importlib.util.module_from_spec(spec)
        sys.modules[nazwa_pakietu] = pkg
        spec.loader.exec_module(pkg)
        
        # Załaduj submoduły config, operator_config, generator
        for sub in ['config', 'operator_config', 'generator']:
            sub_spec = importlib.util.spec_from_file_location(
                f"{nazwa_pakietu}.{sub}",
                docx_dir / f"{sub}.py",
            )
            if sub_spec is None or sub_spec.loader is None:
                continue
            sub_mod = importlib.util.module_from_spec(sub_spec)
            sys.modules[f"{nazwa_pakietu}.{sub}"] = sub_mod
            sub_spec.loader.exec_module(sub_mod)
        
        generuj_pismo = sys.modules[f"{nazwa_pakietu}.generator"].generuj_pismo
        
    except Exception as e:
        print(f"[DocxBridge] Nie można zaimportować generatora: {e}", file=sys.stderr)
        return None
    
    dane = mapuj_vault_na_schemat_docx(vault)
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    
    try:
        wynik = generuj_pismo(dane, output_path)
        return wynik if isinstance(wynik, Path) else output_path
    except Exception as e:
        print(f"[DocxBridge] Błąd generuj_pismo: {e}", file=sys.stderr)
        return None
    finally:
        if str(pakiet_dir) in sys.path:
            sys.path.remove(str(pakiet_dir))


if __name__ == '__main__':
    # Smoke test
    import argparse
    import json
    ap = argparse.ArgumentParser(description='DocxBridge — test mapowania vault → Docx')
    ap.add_argument('--vault-json', required=True, help='Ścieżka do stan_sprawy.json')
    ap.add_argument('--output', required=True, help='Docelowa ścieżka DOCX')
    args = ap.parse_args()
    
    vault = json.loads(Path(args.vault_json).read_text(encoding='utf-8'))
    
    print("=== Mapowanie vault → Docx schema ===")
    dane = mapuj_vault_na_schemat_docx(vault)
    print(json.dumps(dane, ensure_ascii=False, indent=2)[:1500])
    
    print("\n=== Generowanie DOCX ===")
    wynik = generuj_przez_docx_mcp(vault, Path(args.output))
    if wynik:
        print(f"✓ Pismo wygenerowane: {wynik}")
        print(f"  Rozmiar: {wynik.stat().st_size} B")
    else:
        print("✗ Generowanie nie powiodło się")
