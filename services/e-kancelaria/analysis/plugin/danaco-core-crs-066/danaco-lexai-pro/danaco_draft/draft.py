#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoDraft — kompilator pisma procesowego.

Czwarty moduł w łańcuchu — wywoływany po DanacoRatio. Pokrywa stare moduły:
  kompilator-pisma, standard-pisma,
  generowanie-artefaktow, kontrola-pisma, audytor-pisma, profil-pisma.

Sub-fazy:
  1. WYBÓR PROFILU — pozew/apelacja/zażalenie/skarga/odpowiedź/wniosek
  2. KOMPILACJA NARRACJI — komparycja → petitum → uzasadnienie → załączniki
  3. STANDARD PISMA — Cambria 11pt / interlinia 1.15 / brak hedgingu / pełna subsumpcja

Plik pisma: DanacoDraft nie tworzy pliku DOCX ani nie korzysta z szablonów DOCX (decyzja
właściciela z 08.10.2026). Plik pisma (PDF) tworzy wyłącznie generator PDF e-kancelaria.app
(`services/e-kancelaria/pdf-generator`), wywoływany przez witrynę i Workera na podstawie wyniku silnika.

TWARDE wymuszenia:
- Ratio musi być wykonane (sprawdzanie material_do_pisma + strategia_zatwierdzona)
- Profil pisma w dozwolonej liście
- Wszystkie sekcje obowiązkowe: komparycja, petitum, uzasadnienie
- Komparycja: oznaczenie sądu, sygnatura, strony, oznaczenie pisma
- Petitum: konkretne żądania (≥1 wniosek)
- Uzasadnienie: ≥3 sekcje merytoryczne (stan faktyczny + zarzuty + wnioski końcowe)
- Brak hedgingu: zakaz słów-buforów ("wydaje się", "być może", "prawdopodobnie")

Po Drafcie zapisuje:
- draft_pisma — pełna struktura pisma
- profil_pisma_uzyty
- kontrola4_wstepna — własny audyt narracyjności (bez hedgingu, subsumpcja)
- etap: DRAFT_OK → AUDIT
- checkpoint: 'po-draft'
"""

import sys
from datetime import datetime
from pathlib import Path

ENGINE_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ENGINE_ROOT))
sys.path.insert(0, str(ENGINE_ROOT / 'skrypty'))

from danaco_index.index import DanacoIndex


# Dozwolone profile pisma (z _legacy_v8.2.1/moduly/profil-pisma.md)
DOZWOLONE_PROFILE = {
    'pozew', 'apelacja', 'zazalenie', 'skarga_kasacyjna', 'skarga_wsa',
    'odpowiedz_na_pozew', 'sprzeciw', 'wniosek', 'odwolanie',
    'subsydiarny_akt_oskarzenia', 'oswiadczenie',
}

# Słowa-bufory (hedging) — zakazane w piśmie procesowym
SLOWA_HEDGINGU = {
    'wydaje się', 'wydaje mi się', 'być może', 'prawdopodobnie',
    'chyba', 'raczej', 'podobno', 'pewnie', 'możliwe że',
    'sądzę że', 'mam wrażenie', 'jakby', 'niejako',
}

# Wymagane sekcje pisma
WYMAGANE_SEKCJE = ('komparycja', 'petitum', 'uzasadnienie')


class DraftError(RuntimeError):
    """Błąd wymuszenia DanacoDraft."""
    pass


def _waliduj_kontekst_wstepny(idx: DanacoIndex) -> tuple[dict, dict]:
    """Sprawdza czy Ratio jest wykonane."""
    naglowek = idx.load('naglowek_sprawy')
    if not naglowek:
        raise DraftError("DanacoDraft: brak nagłówka. Najpierw DanacoBrief.")

    material = idx.load('material_do_pisma')
    if not material:
        raise DraftError(
            "DanacoDraft: brak material_do_pisma. Najpierw DanacoRatio "
            "(analiza prawna z subsumpcjami)."
        )

    strategia = idx.load('strategia_zatwierdzona')
    if not strategia or not strategia.get('wariant'):
        raise DraftError(
            "DanacoDraft: brak strategii zatwierdzonej. DanacoRatio musi "
            "ustalić wybrany wariant PVP (A/B/C)."
        )

    return naglowek, material


def waliduj_komparycje(komp: dict, naglowek: dict) -> list[str]:
    """Walidacja komparycji pisma."""
    problemy = []
    if not komp.get('oznaczenie_sadu'):
        problemy.append("Komparycja: brak oznaczenia sądu (np. 'Sąd Okręgowy w...')")
    if not komp.get('sygnatura'):
        problemy.append("Komparycja: brak sygnatury")
    if not komp.get('strony'):
        problemy.append("Komparycja: brak oznaczenia stron")
    if not komp.get('oznaczenie_pisma'):
        problemy.append("Komparycja: brak oznaczenia pisma (np. 'APELACJA')")
    return problemy


def waliduj_petitum(pet: list) -> list[str]:
    """Walidacja petitum (wniosków)."""
    problemy = []
    if not pet:
        problemy.append("Petitum puste — pismo musi zawierać konkretne żądania")
    elif len(pet) < 1:
        problemy.append("Petitum musi zawierać co najmniej 1 wniosek")
    for i, w in enumerate(pet, 1):
        if not w.get('tresc'):
            problemy.append(f"Wniosek #{i}: brak treści")
        elif len(w.get('tresc', '')) < 10:
            problemy.append(f"Wniosek #{i}: treść za krótka (<10 znaków)")
    return problemy


def waliduj_uzasadnienie(uzas: list) -> list[str]:
    """Walidacja uzasadnienia."""
    problemy = []
    if not uzas:
        problemy.append("Uzasadnienie puste — pismo musi zawierać uzasadnienie")
        return problemy
    if len(uzas) < 3:
        problemy.append(
            f"Uzasadnienie ma {len(uzas)} sekcji. Wymagane ≥3 (stan faktyczny, "
            f"zarzuty/argumenty merytoryczne, wnioski końcowe)."
        )
    for i, sek in enumerate(uzas, 1):
        if not sek.get('tytul'):
            problemy.append(f"Uzasadnienie sekcja #{i}: brak tytułu")
        if not sek.get('tresc'):
            problemy.append(f"Uzasadnienie sekcja #{i}: brak treści")
        elif len(sek.get('tresc', '')) < 100:
            problemy.append(
                f"Uzasadnienie sekcja #{i} ('{sek.get('tytul', '?')}'): "
                f"treść za krótka ({len(sek.get('tresc', ''))} znaków, wymagane ≥100)"
            )
    return problemy


def _wzorzec_hedgingu(slowo: str) -> "re.Pattern":
    # Całe wyrazy: „zapewnienie”, „uprawdopodobnienie” i ustawowe „chyba że” (art. 471 k.c.) nie są hedgingiem.
    import re
    wzor = r"\b" + r"\s+".join(re.escape(w) for w in slowo.split()) + r"\b"
    if slowo == 'chyba':
        wzor += r"(?!,?\s+że\b)"
    if slowo.endswith(' że'):
        wzor = wzor.replace(r"\s+że", r",?\s+że")
    return re.compile(wzor)


def wykryj_hedging(tekst: str, slowa=None) -> list[str]:
    """Wyszukuje słowa-bufory w tekście (zakazane w piśmie procesowym), wyłącznie jako całe wyrazy."""
    tekst_lower = (tekst or '').lower()
    return sorted(s for s in (slowa or SLOWA_HEDGINGU) if _wzorzec_hedgingu(s).search(tekst_lower))


import re as _re

# Wzorzec placeholdera: [WIELKIE_LITERY+ ...] o długości ≥3 wewnątrz nawiasów
PLACEHOLDER_PATTERN = _re.compile(r'\[[A-ZĄĆĘŁŃÓŚŹŻ][A-ZĄĆĘŁŃÓŚŹŻ\s\-_/]{2,}[A-ZĄĆĘŁŃÓŚŹŻ\]]', _re.UNICODE)

# Lista pól szablonu ze SKILL.md i danaco_draft/instrukcja.md (sekcja "Mapa pól szablonu")
SZABLON_PLACEHOLDERS_KNOWN = [
    'Tytuł dokumentu', 'Data', 'nr ewidencji wew', 'autor',
    'DANE ODBIORCY', 'WYDZIAŁ', 'adres', 'kod pocztowy i miasto',
    'sąd i wydział', 'ROLA PROCESOWA',
    'IMIĘ I NAZWISKO', 'adres korespondencyjny',
    'nr pesel lub inne dane identyfikacyjne',
    'TYTUŁ - RODZAJ PISMA PROCESOWEGO',
    'PODTYTUŁ I ZAKRES PROCESOWY PISMA',
    'rodzaj dokumentu - załącznik nr 1', 'ilość',
]


def waliduj_brak_placeholderow(draft: dict) -> list[str]:
    """
    Wymusza brak nieuzupełnionych placeholderów szablonu w piśmie.

    Pismo procesowe nie może zawierać placeholderów typu [DANE ODBIORCY],
    [WYDZIAŁ], [Tytuł dokumentu] po wyjściu z DanacoDraft. Każdy placeholder
    pozostały w treści to kandydat do publicznej wpadki przed sądem.

    Args:
        draft: dict z polami komparycja, petitum, uzasadnienie, zalaczniki

    Returns:
        Lista problemów (placeholderów znalezionych w sekcjach).
        Pusta lista = OK.
    """
    problemy = []

    def _szukaj_w_tekscie(tekst: str, lokalizacja: str) -> None:
        if not tekst:
            return
        znalezione = PLACEHOLDER_PATTERN.findall(tekst)
        # Dedup
        znalezione = sorted(set(znalezione))
        for plh in znalezione:
            problemy.append(f"PLACEHOLDER w {lokalizacja}: {plh}")

    # Sprawdź komparycję
    komp = draft.get('komparycja', {})
    if isinstance(komp, dict):
        for klucz, wartosc in komp.items():
            if isinstance(wartosc, str):
                _szukaj_w_tekscie(wartosc, f"komparycja.{klucz}")

    # Sprawdź petitum
    for i, wniosek in enumerate(draft.get('petitum', []) or []):
        if isinstance(wniosek, dict):
            _szukaj_w_tekscie(wniosek.get('tresc', ''), f"petitum[{i}]")
        elif isinstance(wniosek, str):
            _szukaj_w_tekscie(wniosek, f"petitum[{i}]")

    # Sprawdź uzasadnienie
    for i, sek in enumerate(draft.get('uzasadnienie', []) or []):
        if isinstance(sek, dict):
            _szukaj_w_tekscie(sek.get('tytul', ''), f"uzasadnienie[{i}].tytul")
            _szukaj_w_tekscie(sek.get('tresc', ''), f"uzasadnienie[{i}].tresc")

    # Sprawdź załączniki
    for i, zal in enumerate(draft.get('zalaczniki', []) or []):
        if isinstance(zal, str):
            _szukaj_w_tekscie(zal, f"zalaczniki[{i}]")

    return problemy


def waliduj_bibliografie_obowiazkowa(draft: dict, vault_state: dict = None) -> list[str]:
    """
    Wymusza obecność niepustej bibliografii w piśmie procesowym.

    Każde pismo procesowe MUSI zawierać:
    - co najmniej 1 cytowany przepis (z LEX_MD)
    - co najmniej 1 cytowane orzeczenie (z LEX_ORZ) — z wyjątkiem profili
      prostych (oswiadczenie, niektóre wnioski incydentalne)

    Args:
        draft: dict z polem 'bibliografia' lub równoznacznym (cytowania
               mogą być scalone w treści uzasadnienia — wówczas walidator
               próbuje wyekstrahować je z tekstu)
        vault_state: opcjonalny pełen stan vault (do sprawdzenia
               wzmocnień z DanacoRatio)

    Returns:
        Lista problemów. Pusta lista = OK.
    """
    problemy = []

    profil = draft.get('profil_pisma', '')

    # Profile zwolnione z wymogu cytowania orzecznictwa
    PROFILE_BEZ_ORZECZNICTWA = {'oswiadczenie'}
    wymaga_orzeczenia = profil not in PROFILE_BEZ_ORZECZNICTWA

    # Bibliografia może być w dedykowanym polu lub wyciągana z treści
    biblio = draft.get('bibliografia', [])

    if biblio and isinstance(biblio, list):
        # Eksplicytna bibliografia — sprawdź typy
        typy = {b.get('typ', '').upper() for b in biblio if isinstance(b, dict)}
        if 'PRZEPIS' not in typy:
            problemy.append("BIBLIOGRAFIA_BRAK_PRZEPISU: brak cytowanego przepisu (typ='PRZEPIS')")
        if wymaga_orzeczenia and 'ORZECZENIE' not in typy and 'LINIA' not in typy:
            problemy.append(
                "BIBLIOGRAFIA_BRAK_ORZECZENIA: brak cytowanego orzeczenia "
                "(typ='ORZECZENIE') ani linii orzeczniczej (typ='LINIA')"
            )
        return problemy

    # Brak eksplicytnej bibliografii — szukaj w treści uzasadnienia
    cala_tresc = []
    for sek in draft.get('uzasadnienie', []) or []:
        if isinstance(sek, dict):
            cala_tresc.append(sek.get('tresc', ''))
    pelny_tekst = '\n'.join(cala_tresc)

    # Wzorce do wykrycia cytowań w treści
    PRZEPIS_PATTERN = _re.compile(
        r'art\.\s*\d+[a-z]?(?:\s*[§¶]\s*\d+[a-z]?)?'
        r'(?:\s+pkt\s+\d+)?\s+'
        r'(?:k\.[a-z]\.?[a-z]?\.?[a-z]?\.?|UKSC|KK[SW]?|PPSA|KSH|KP[CKAW]|KRO|KK|KC|KP)',
        _re.IGNORECASE
    )
    ORZECZENIE_PATTERN = _re.compile(
        r'\b[IVX]+\s+[A-Z]{1,5}[a-z]?\s+\d+/\d{2,4}\b'
    )
    LINIA_PATTERN = _re.compile(r'linia[\s_]*orzecznicza\s*(?:nr\s*)?\d+', _re.IGNORECASE)

    przepisy_znalezione = PRZEPIS_PATTERN.findall(pelny_tekst)
    orzeczenia_znalezione = ORZECZENIE_PATTERN.findall(pelny_tekst)
    linie_znalezione = LINIA_PATTERN.findall(pelny_tekst)

    if not przepisy_znalezione:
        problemy.append(
            "BIBLIOGRAFIA_BRAK_PRZEPISU: w uzasadnieniu nie wykryto żadnego "
            "cytowania przepisu (wzorzec 'art. X k.[kpc/kpk/kc/kk]'). "
            "Dodaj sekcję bibliografii lub powołuj przepisy w treści."
        )

    if wymaga_orzeczenia and not orzeczenia_znalezione and not linie_znalezione:
        # Sprawdź vault_state.wzmocnienia jako fallback
        wzm_lista = []
        if vault_state:
            wzm = vault_state.get('wzmocnienia', {})
            wzm_lista = wzm.get('lista', []) if isinstance(wzm, dict) else []

        if not wzm_lista:
            problemy.append(
                f"BIBLIOGRAFIA_BRAK_ORZECZENIA: profil '{profil}' wymaga "
                "powołania orzecznictwa lub linii orzeczniczej. "
                "Dodaj sygnatury w treści (np. 'I CSK 234/22') lub linię "
                "orzeczniczą, lub uruchom DanacoRatio z --auto-wzmocnij-z-lex."
            )

    return problemy


def kontrola4_narracyjnosc(draft: dict) -> dict:
    """
    Wstępna własna kontrola narracyjności (przed DanacoAudit Gate 4).
    Zwraca raport: {ok, hedging_znaleziony, sekcje_problemowe}
    """
    raport = {
        'ok': True,
        'hedging_znaleziony': [],
        'sekcje_problemowe': [],
    }
    cala_tresc = []
    for sek in draft.get('uzasadnienie', []):
        cala_tresc.append(sek.get('tresc', ''))

    pelny_tekst = '\n'.join(cala_tresc)
    hedging = wykryj_hedging(pelny_tekst)
    if hedging:
        raport['ok'] = False
        raport['hedging_znaleziony'] = hedging

    for sek in draft.get('uzasadnienie', []):
        if len(sek.get('tresc', '')) < 100:
            raport['sekcje_problemowe'].append(sek.get('tytul', '?'))
            raport['ok'] = False

    return raport


def uruchom_draft(
    root: str,
    sygnatura: str,
    profil_pisma: str,
    komparycja: dict,
    petitum: list,
    uzasadnienie: list,
    zalaczniki: list = None,
    force: bool = False,
) -> dict:
    """
    Uruchamia DanacoDraft: kompilacja pisma procesowego.

    Args:
        root: Katalog danych
        sygnatura: Sygnatura sprawy
        profil_pisma: Profil pisma (pozew/apelacja/zazalenie/...)
        komparycja: dict z oznaczeniem sądu, sygnaturą, stronami, oznaczeniem pisma
        petitum: Lista wniosków
        uzasadnienie: Lista sekcji uzasadnienia
        zalaczniki: Opcjonalna lista załączników
        force: Ignoruj średnie wymuszenia

    Raises:
        DraftError: Gdy walidacja nie przeszła
    """
    idx = DanacoIndex(root, sygnatura)
    naglowek, material = _waliduj_kontekst_wstepny(idx)

    # Walidacja profilu
    if profil_pisma not in DOZWOLONE_PROFILE:
        raise DraftError(
            f"DanacoDraft: profil_pisma '{profil_pisma}' niepoprawny. "
            f"Dozwolone: {sorted(DOZWOLONE_PROFILE)}"
        )

    # Walidacja sekcji
    problemy = []
    problemy.extend(waliduj_komparycje(komparycja, naglowek))
    problemy.extend(waliduj_petitum(petitum))
    problemy.extend(waliduj_uzasadnienie(uzasadnienie))

    # Kompozycja draft (przed walidacją placeholderów/bibliografii — potrzebują pełnego draftu)
    draft_pre = {
        'profil_pisma': profil_pisma,
        'komparycja': komparycja,
        'petitum': petitum,
        'uzasadnienie': uzasadnienie,
        'zalaczniki': zalaczniki or [],
    }

    # NOWE walidatory v8.3.3 (S2):
    # 1. Brak placeholderów szablonu
    placeholdery = waliduj_brak_placeholderow(draft_pre)
    if placeholdery:
        problemy.append("PLACEHOLDER_NIEZAKONCZONY — pismo zawiera nieuzupełnione pola szablonu:")
        problemy.extend([f"  {p}" for p in placeholdery])

    # 2. Bibliografia obowiązkowa (z fallback do vault.wzmocnienia)
    try:
        vault_state = idx.load_all()
    except Exception:
        vault_state = {}
    biblio_problemy = waliduj_bibliografie_obowiazkowa(draft_pre, vault_state)
    problemy.extend(biblio_problemy)

    if problemy and not force:
        raise DraftError(
            "DanacoDraft: walidacja struktury pisma nie przeszła. Operator musi naprawić:\n  - "
            + "\n  - ".join(problemy)
        )

    # Kompozycja draft
    draft = {
        'profil_pisma': profil_pisma,
        'komparycja': komparycja,
        'petitum': petitum,
        'uzasadnienie': uzasadnienie,
        'zalaczniki': zalaczniki or [],
        'data_kompilacji': datetime.now().isoformat(),
        'sygnatura': sygnatura,
    }

    # Kontrola 4 wstępna — narracyjność
    kontrola4 = kontrola4_narracyjnosc(draft)
    if not kontrola4['ok'] and not force:
        komunikat = "DanacoDraft: kontrola 4 (narracyjność) nie przeszła:\n"
        if kontrola4['hedging_znaleziony']:
            komunikat += f"  - Słowa-bufory (hedging): {kontrola4['hedging_znaleziony']}\n"
        if kontrola4['sekcje_problemowe']:
            komunikat += f"  - Sekcje za krótkie: {kontrola4['sekcje_problemowe']}\n"
        komunikat += (
            "\nPismo procesowe nie hedguje. Zamień 'wydaje się że X' na 'X', "
            "'prawdopodobnie X' na 'X'. Argumentuj wprost."
        )
        raise DraftError(komunikat)

    # Zapis w vault
    idx.save('draft_pisma', draft)
    idx.save('profil_pisma_uzyty', {'profil': profil_pisma})
    idx.save('kontrola4_wstepna', kontrola4)

    # Update meta
    idx.save('_meta_etap', {'etap': 'DRAFT_OK → AUDIT'})
    idx.save('_meta_numer_punktu_kontrolnego', {'numer_punktu_kontrolnego': 4})
    idx.checkpoint('po-draft')

    return {
        'ok': True,
        'sygnatura': sygnatura,
        'profil_pisma': profil_pisma,
        'liczba_wnioskow_petitum': len(petitum),
        'liczba_sekcji_uzasadnienia': len(uzasadnienie),
        'liczba_zalacznikow': len(zalaczniki or []),
        'kontrola4_wstepna_ok': kontrola4['ok'],
        'checkpoint': 'po-draft',
        'ostrzezenia_walidacji': problemy if force else [],
        'nastepny_modul': {
            'modul': 'DanacoAudit',
            'instrukcja': 'danaco_audit/instrukcja.md',
            'skrypt': 'danaco_audit/audit.py',
            'opis': 'Kontrole jakości Gate 0–4 + system blokad',
        },
        'komunikat': (
            f"DanacoDraft OK — pismo {profil_pisma} dla sprawy {sygnatura} skompilowane: "
            f"{len(petitum)} wniosków, {len(uzasadnienie)} sekcji uzasadnienia. "
            f"Następny krok: DanacoAudit (Gate 0–4)."
        ),
    }


def cli():
    import argparse, json
    ap = argparse.ArgumentParser(description='DanacoDraft — kompilacja pisma')
    ap.add_argument('--root', required=True)
    ap.add_argument('--sygnatura', required=True)
    ap.add_argument('--draft-json', required=True,
                    help='Plik JSON z {profil_pisma, komparycja, petitum, uzasadnienie, zalaczniki?}')
    ap.add_argument('--force', action='store_true')
    args = ap.parse_args()

    plik = json.loads(Path(args.draft_json).read_text(encoding='utf-8'))
    try:
        wynik = uruchom_draft(
            root=args.root,
            sygnatura=args.sygnatura,
            profil_pisma=plik['profil_pisma'],
            komparycja=plik['komparycja'],
            petitum=plik['petitum'],
            uzasadnienie=plik['uzasadnienie'],
            zalaczniki=plik.get('zalaczniki'),
            force=args.force,
        )
        print(json.dumps(wynik, ensure_ascii=False, indent=2))
        sys.exit(0)
    except DraftError as e:
        print(f"\n✗ {e}", file=sys.stderr)
        sys.exit(2)


if __name__ == '__main__':
    cli()
