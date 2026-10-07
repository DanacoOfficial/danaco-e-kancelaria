#!/usr/bin/env python3
"""
DocxBridge — adapter generacji pisma dla DanacoDraft (generator dwuszablonowy B3).

DanacoDraft produkuje strukturę vault z polami `komparycja`, `petitum`, `uzasadnienie`.
Danaco Docx (server.py + generator.py) oczekuje innego schematu (`sad.nazwa`, ...).

Ten moduł udostępnia generator dwuszablonowy B3 oraz parsery komparycji
(`parsuj_strony`, `parsuj_sad`) używane przez `danaco_draft.generator_pism`.

Użycie z DanacoDraft (flag --uzyj-docx-mcp):
    from danaco_draft.docx_bridge import generuj_pismo_z_szablonu
    wynik = generuj_pismo_z_szablonu(vault_state)

Szablony pisma: danaco_draft/assets/szablon_pism_*.docx.
"""
from danaco_wspolne.log import get_logger
_log = get_logger(__name__)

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


def generuj_pismo_z_szablonu(vault: dict, brief: Optional[dict] = None,
                             klasa: Optional[str] = None,
                             out_path: Optional[str] = None) -> dict:
    """B3 — generacja pisma z dwóch szablonów operatora (obszerne/krótkie).
    Klasa dobierana z profilu pisma (gdy nie podana). Zwraca raport generatora
    (ok, klasa, sciezka, pozostale_placeholdery, naruszenia_zalacznikow)."""
    from danaco_draft.generator_pism import generuj_pismo
    return generuj_pismo(brief or {}, vault, klasa=klasa, out_path=out_path)
