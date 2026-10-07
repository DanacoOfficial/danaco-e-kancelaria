#!/usr/bin/env python3
"""
DanacoDraft — kompilator pisma procesowego.


Czwarty moduł w łańcuchu — wywoływany po DanacoSubsumpcja. Pokrywa stare moduły:
  kompilator-pisma, standard-pisma, generowanie-docx,
  generowanie-artefaktow, kontrola-pisma, audytor-pisma, profil-pisma.

Sub-fazy:
  1. WYBÓR PROFILU — pozew/apelacja/zażalenie/skarga/odpowiedź/wniosek
  2. KOMPILACJA NARRACJI — komparycja → petitum → uzasadnienie → załączniki
  3. STANDARD PISMA — Cambria 11pt / interlinia 1.15 / brak hedgingu / pełna subsumpcja
  4. GENEROWANIE DOCX — generator dwuszablonowy B3 (danaco_draft/assets/)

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
- sciezka_docx — gdzie zapisany plik (gdy wygenerowano)
- bramka4_wstepna — własny audyt narracyjności (bez hedgingu, subsumpcja)
- etap: DRAFT_OK → AUDIT
- checkpoint: 'po-draft'
"""
from danaco_wspolne.log import get_logger
_log = get_logger(__name__)

import sys
from datetime import datetime
from pathlib import Path

SILNIK_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(SILNIK_ROOT))
sys.path.insert(0, str(SILNIK_ROOT / 'skrypty'))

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


def _waliduj_kontekst_wstepny(idx: DanacoIndex, force: bool = False) -> tuple[dict, dict]:
    """Sprawdza czy Ratio jest wykonane. Gdy force=True — kontynuuje ze stubami."""
    naglowek = idx.load('naglowek_sprawy')
    if not naglowek:
        if not force:
            raise DraftError("DanacoDraft: brak nagłówka. Najpierw DanacoBrief.")
        naglowek = {}

    material = idx.load('material_do_pisma')
    if not material:
        if not force:
            raise DraftError(
                "DanacoDraft: brak material_do_pisma. Najpierw DanacoSubsumpcja "
                "(analiza prawna z subsumpcjami)."
            )
        material = {}

    strategia = idx.load('strategia_zatwierdzona')
    if not strategia or not strategia.get('wariant'):
        if not force:
            raise DraftError(
                "DanacoDraft: brak strategii zatwierdzonej. DanacoSubsumpcja musi "
                "ustalić wybrany wariant PVP (A/B/C)."
            )
        strategia = dict(strategia or {}, wariant='A')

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


def wykryj_hedging(tekst: str) -> list[str]:
    """Wyszukuje słowa-bufory w tekście (zakazane w piśmie procesowym).

    Dwa źródła wykrywania:
    1. Lokalna lista SLOWA_HEDGINGU (13 zwrotów) — zawsze dostępna, zero zależności.
    2. Katalog DanacoStyl (zwroty_i_wzorce.json, severity=BLOK) — gdy moduł stylu
       jest dostępny. Wnosi POSTAWĘ niepewności wyrażoną inaczej niż 13 literałów
       (np. 'można przyjąć', 'nie można wykluczyć') ORAZ przerzucanie weryfikacji
       ('należy zweryfikować w LEX') — czyli zakazy, których lokalna lista nie zna.

    To domyka W-jezyk-2: styl PROWADZI redakcję z konsekwencją (BLOK zatrzymuje
    draft w bramce 4), a nie diagnozuje dopiero gotowe, złożone pismo. Łagodna
    degradacja — gdy moduł stylu niedostępny, działa sama lista lokalna."""
    znalezione = []
    tekst_lower = tekst.lower()
    for slowo in SLOWA_HEDGINGU:
        if slowo in tekst_lower:
            znalezione.append(slowo)
    znalezione.extend(_hedging_z_katalogu_stylu(tekst))
    # dedup zachowując kolejność
    out, widziane = [], set()
    for s in znalezione:
        if s not in widziane:
            widziane.add(s)
            out.append(s)
    return out


def _hedging_z_katalogu_stylu(tekst: str) -> list[str]:
    """Zwraca frazy o severity BLOK z katalogu DanacoStyl (hedging +
    przerzucanie_weryfikacji). Zachowawcze: każdy błąd importu/danych = []
    (warstwa stylu jest opcjonalna dla samego skompilowania pisma)."""
    if not tekst:
        return []
    try:
        from danaco_styl import styl as _styl
        problemy = _styl.waliduj_styl_sn(tekst, severity_filter=['BLOK'])
    except Exception as _exc:  # noqa: BLE001 — styl opcjonalny; draft nie pada na jego braku
        _log.debug("DanacoDraft: katalog stylu niedostępny (%s) — sama lista lokalna", _exc)
        return []
    return [str(p.get('fraza')) for p in problemy if p.get('fraza')]


import re as _re

# Wzorzec placeholdera: [WIELKIE_LITERY+ ...] o długości ≥3 wewnątrz nawiasów
PLACEHOLDER_PATTERN = _re.compile(r'\[[A-ZĄĆĘŁŃÓŚŹŻ][A-ZĄĆĘŁŃÓŚŹŻ\s\-_/]{2,}[A-ZĄĆĘŁŃÓŚŹŻ\]]', _re.UNICODE)

# Most subsumpcyjny w treści uzasadnienia (W-degradacja-output-2): powołanie
# przepisu + czasownik performatywny żądania = domknięcie norma→skutek.
PRZEPIS_W_TRESCI = _re.compile(r'art\.\s*\d+', _re.IGNORECASE)
SKUTEK_CZASOWNIKI_DRAFT = (
    'wnoszę', 'wnosimy', 'żądam', 'żądamy', 'domagam', 'domagamy',
    'zasądzić', 'zasądzenia', 'uchylić', 'uchylenia', 'oddalić', 'oddalenia',
    'zobowiązać', 'nakazać', 'stwierdzić', 'unieważnić', 'zmienić', 'zmianę',
    'należy', 'zasadne', 'uzasadnia', 'uzasadnione', 'skutkuje', 'prowadzi do',
    'naruszył', 'naruszenie', 'narusza', 'podlega',
)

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
               wzmocnień z DanacoSubsumpcja)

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
                "orzeczniczą, lub uruchom DanacoSubsumpcja z --auto-wzmocnij-z-lex."
            )

    # PROWENANCJA (anty-halucynacja, kanon §5.1 / bramka 3): sygnatura, która JEST
    # w piśmie, ale NIE pochodzi z bazy LEX (brak śladu w lex_trace), to cytat
    # zmyślony w formacie. Regex sprawdza tylko KSZTAŁT — tu domykamy go cross-checkiem
    # ze śladem prowenancji, gdy vault go zawiera (W-lex-6 / W-degradacja-output-3).
    problemy.extend(_waliduj_prowenancje_cytatow(orzeczenia_znalezione, vault_state))

    return problemy


def _zrodla_lex_trace(vault_state: dict) -> set:
    """Zbiera zbiór źródeł/sygnatur z lex_trace sprawy (prowenancja LEX).
    Każdy wpis trace niesie 'zrodla' (lista) i 'argument' — analogicznie do
    Audit Gate 3. Zwraca zbiór stringów do cross-checku z cytatami pisma."""
    zrodla = set()
    if not isinstance(vault_state, dict):
        return zrodla
    trace = vault_state.get('lex_trace') or []
    if not isinstance(trace, list):
        return zrodla
    for t in trace:
        if not isinstance(t, dict):
            continue
        for z in (t.get('zrodla') or []):
            if str(z).strip():
                zrodla.add(str(z).strip())
        arg = t.get('argument')
        if arg and str(arg).strip():
            zrodla.add(str(arg).strip())
    return zrodla


def _waliduj_prowenancje_cytatow(sygnatury: list, vault_state: dict) -> list[str]:
    """Cross-check: każda sygnatura orzeczenia powołana w piśmie MUSI mieć ślad
    prowenancji w lex_trace (pochodzić z wywołania nawigatora LEX). Sygnatura
    'w formacie', ale spoza bazy/śladu = cytat zmyślony → BLOK.

    Zachowawcze: gdy w vault NIE MA jeszcze żadnego lex_trace, nie blokujemy
    (prowenancja egzekwowana osobno w Audit Gate 3 — tu nie pozorujemy wyniku
    przy braku materiału, zgodnie z 'POMINIĘTA, nie pozorny PASS')."""
    if not sygnatury:
        return []
    zrodla = _zrodla_lex_trace(vault_state)
    if not zrodla:
        return []  # brak warstwy prowenancji w vault — nie blokuj tutaj (Gate 3 osobno)
    problemy = []
    for syg in sorted(set(s for s in sygnatury if str(s).strip())):
        s = str(syg).strip()
        if s in zrodla or any(s in z for z in zrodla):
            continue
        problemy.append(
            f"BIBLIOGRAFIA_CYTAT_BEZ_PROWENANCJI: sygnatura '{s}' powołana w "
            f"piśmie nie ma śladu w LEX_TRACE (cytat zmyślony w formacie lub "
            f"spoza bazy LEX). Pobierz orzeczenie przez nawigator LEX "
            f"(lex_pakiet/lex_wzmocnij) przed powołaniem."
        )
    return problemy


def wykryj_subsumpcje_w_tresci(uzas: list) -> dict:
    """Wykrywa, czy uzasadnienie NIESIE domknięty most subsumpcyjny, a nie tylko
    spełnia próg długości. Most domyka się gdy w treści współwystępują: NORMA
    (powołanie przepisu) ORAZ SKUTEK (czasownik performatywny żądania). Brak
    któregokolwiek ogniwa = 'przeskok przez subsumpcję' — najkosztowniejsza wada
    wg kanonu (W-degradacja-output-2).

    Zwraca {ma_norme, ma_skutek, domkniety}."""
    tekst = '\n'.join(
        sek.get('tresc', '') for sek in (uzas or []) if isinstance(sek, dict)
    )
    ma_norme = bool(PRZEPIS_W_TRESCI.search(tekst))
    tekst_lower = tekst.lower()
    ma_skutek = any(cz in tekst_lower for cz in SKUTEK_CZASOWNIKI_DRAFT)
    return {
        'ma_norme': ma_norme,
        'ma_skutek': ma_skutek,
        'domkniety': ma_norme and ma_skutek,
    }


def bramka4_narracyjnosc(draft: dict) -> dict:
    """
    Wstępna własna kontrola narracyjności (przed DanacoAudit Gate 4).
    Zwraca raport: {ok, hedging_znaleziony, sekcje_problemowe}
    """
    raport = {
        'ok': True,
        'hedging_znaleziony': [],
        'sekcje_problemowe': [],
        'subsumpcja': {},
        'przeskok_subsumpcji': False,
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

    # MOST SUBSUMPCYJNY (W-degradacja-output-2): bramka mierzy JAKOŚĆ wnioskowania,
    # nie tylko długość. Uzasadnienie, które ma sekcje >=100 znaków bez hedgingu,
    # ale NIE domyka mostu norma→skutek (cytuje przepis, lecz nie wiąże go z żądaniem,
    # albo żąda bez podstawy), to 'przeskok przez subsumpcję' — najkosztowniejsza wada.
    uzas = draft.get('uzasadnienie', []) or []
    sub = wykryj_subsumpcje_w_tresci(uzas)
    raport['subsumpcja'] = sub
    if uzas and not sub['domkniety']:
        raport['ok'] = False
        raport['przeskok_subsumpcji'] = True

    return raport


def uruchom_draft(
    root: str,
    sygnatura: str,
    profil_pisma: str,
    komparycja: dict,
    petitum: list,
    uzasadnienie: list,
    zalaczniki: list = None,
    generuj_docx: bool = False,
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
        generuj_docx: Czy wygenerować plik DOCX (generator B3 / python-docx)
        force: Ignoruj średnie wymuszenia

    Raises:
        DraftError: Gdy walidacja nie przeszła
    """
    idx = DanacoIndex(root, sygnatura)
    naglowek, material = _waliduj_kontekst_wstepny(idx, force=force)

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

    # Bramka 4 wstępna — narracyjność
    bramka4 = bramka4_narracyjnosc(draft)
    if not bramka4['ok'] and not force:
        komunikat = "DanacoDraft: bramka 4 (narracyjność) nie przeszła:\n"
        if bramka4['hedging_znaleziony']:
            komunikat += f"  - Słowa-bufory (hedging): {bramka4['hedging_znaleziony']}\n"
        if bramka4['sekcje_problemowe']:
            komunikat += f"  - Sekcje za krótkie: {bramka4['sekcje_problemowe']}\n"
        if bramka4.get('przeskok_subsumpcji'):
            _sub = bramka4.get('subsumpcja', {})
            _brak = []
            if not _sub.get('ma_norme'):
                _brak.append("powołania normy (art. ...)")
            if not _sub.get('ma_skutek'):
                _brak.append("performatywnego żądania (wnoszę/zasądzić/uchylić)")
            komunikat += (
                "  - PRZESKOK PRZEZ SUBSUMPCJĘ: uzasadnienie nie domyka mostu "
                "norma→skutek; brak " + " oraz ".join(_brak) + ".\n"
            )
        komunikat += (
            "\nPismo procesowe nie hedguje. Zamień 'wydaje się że X' na 'X', "
            "'prawdopodobnie X' na 'X'. Argumentuj wprost. Domknij subsumpcję: "
            "powołaj normę i zwiąż ją z konkretnym żądaniem procesowym."
        )
        raise DraftError(komunikat)

    # Generowanie DOCX (gdy zlecone)
    sciezka_docx = None
    eksport_pisma = None
    if generuj_docx:
        sciezka_docx = _generuj_docx(idx, draft)

    # Zapis w vault
    idx.save('draft_pisma', draft)
    idx.save('profil_pisma_uzyty', {'profil': profil_pisma})
    idx.save('bramka4_wstepna', bramka4)
    if sciezka_docx:
        idx.save('sciezka_docx', {'sciezka': sciezka_docx})
        # D-01: zarejestruj gotowe pismo jako EKSPORT (analogicznie do DanacoStudio)
        # do `.danaco-index['eksporty']` → most/delta['artefakty'] → sync →
        # vault.cases[].artefakty[]. Rejestracja jest dodatkowa wobec zapisu sekcji —
        # błąd rejestru nie unieważnia draftu.
        # UWAGA (kontrakt HUB↔silnik — NIE rozwiązane tutaj): rekord eksportu trafia
        # do vault.cases[].artefakty[], ale endpoint /api/case/{id}/artefakty (HUB)
        # listuje WYŁĄCZNIE skan katalogu `_claude/<agent>/` (artefakty.list_artefakty),
        # a NIE vault.cases[].artefakty[] — więc samą rejestracją eksportu pismo NIE
        # pojawi się jeszcze w bibliotece artefaktów HUB. Domknięcie wymaga zmiany
        # POZA tym plikiem (plugin nie importuje modułu HUB): albo materializacji
        # artefaktu przez artefakty.save_artefakt(agent_key='agent-8-redaktor') po
        # stronie mostu/serwera, albo scalenia obu źródeł w endpointcie /artefakty.
        try:
            _dok_eksportu = 'pismo_' + profil_pisma
            _wersja_pisma = idx.nastepna_wersja(_dok_eksportu)
            eksport_pisma = idx.zarejestruj_eksport(
                _dok_eksportu, sciezka_docx,
                wersja=_wersja_pisma, etap='DanacoDraft')
        except Exception as _exc:  # noqa: BLE001 — rejestracja eksportu nie blokuje draftu
            _log.warning("DanacoDraft: nie zarejestrowano pisma jako eksportu "
                         "(%s) — pismo zapisane, ale moze nie trafic do HUB", _exc)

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
        'bramka4_wstepna_ok': bramka4['ok'],
        'sciezka_docx': sciezka_docx,
        'eksport_pisma': eksport_pisma,
        'checkpoint': 'po-draft',
        'ostrzezenia_walidacji': problemy if force else [],
        'nastepny_modul': {
            'modul': 'DanacoAudit',
            'instrukcja': 'danaco_audit/instrukcja.md',
            'skrypt': 'danaco_audit/audit.py',
            'opis': 'Bramki jakości Gate 0–4 + system blokad',
        },
        'komunikat': (
            f"DanacoDraft OK — pismo {profil_pisma} dla sprawy {sygnatura} skompilowane: "
            f"{len(petitum)} wniosków, {len(uzasadnienie)} sekcji uzasadnienia. "
            f"Następny krok: DanacoAudit (Gate 0–4)."
        ),
    }


def _generuj_docx(idx: DanacoIndex, draft: dict) -> str:
    """
    Generuje plik DOCX. Hierarchia:

    1. **Generator B3 — dwa szablony operatora** (`generuj_pismo_z_szablonu`,
       szablony `danaco_draft/assets/szablon_pism_*.docx`) — preferowane źródło;
       klasa (obszerne/krótkie) dobierana wg profilu pisma.
    2. **Wbudowany python-docx** — fallback gdy DocxBridge niedostępny.
       Czcionka Cambria 11, struktura podstawowa: komparycja → petitum →
       uzasadnienie → załączniki.
    3. **Markdown** — gdy python-docx też nie ma.
    """
    # audyt v2 #17: pismo MUSI lądować w danaco-canvas/ (serwowane przez HUB
    # canvas-file). Wcześniej szło do .danaco-rejestr/pisma/ — endpoint canvas-file
    # tego nie serwuje (klik = 404). Dodatkowo idx.danaco_path to str (nie Path),
    # więc dawny `danaco_path / 'pisma'` i tak rzucał TypeError przy generuj_docx.
    sciezka = idx.kat_canvas / f"{draft['profil_pisma'].upper()}_{idx.sygnatura.replace('/', '-').replace(' ', '_')}.docx"
    sciezka.parent.mkdir(parents=True, exist_ok=True)

    # ── PRIORYTET 0: generator B3 — dwa szablony operatora (obszerne/krótkie) ──
    # Forma pisma pochodzi z realnych szablonów operatora; klasa dobierana wg
    # profilu (krótkie: wnioski/incydentalne; obszerne: pozwy/pisma inicjujące).
    try:
        from danaco_draft.docx_bridge import generuj_pismo_z_szablonu
        _vault = idx.load_all() if hasattr(idx, 'load_all') else {}
        _vault['draft_pisma'] = draft  # zawsze bieżący draft (nie stale z vaulta)
        if not _vault.get('naglowek_sprawy'):
            _vault['naglowek_sprawy'] = idx.load('naglowek_sprawy') or {}
        _wb3 = generuj_pismo_z_szablonu(_vault, out_path=str(sciezka))
        if _wb3 and _wb3.get('sciezka'):
            return str(_wb3['sciezka'])
    except ImportError as _exc:
        # Zależność opcjonalna niedostępna — świadoma graceful
        # degradation (komponent działa w trybie ograniczonym).
        _log.debug("Świadome wyciszenie wyjątku w %s: %r", __name__, _exc)
        pass
    except Exception as exc:
        _log.warning("DanacoDraft: generator B3 błąd (%s) — fallback do python-docx", exc)

    # ── (PRIORYTET 1 A–J — WYCOFANY) ─────────────────────────────────────────
    # Stary szablon kancelaryjny A–J został wycofany. Produkcję prowadzi
    # PRIORYTET 0 (generator B3, szablon_pism_obszerne/krotkie); gdy niedostępny
    # — schodzimy wprost do wbudowanego python-docx poniżej.

    # ── PRIORYTET 2: wbudowany python-docx ───────────────────────────────────
    try:
        from docx import Document
        from docx.shared import Pt
        doc = Document()
        # Czcionka domyślna Cambria 11
        styl = doc.styles['Normal']
        styl.font.name = 'Cambria'
        styl.font.size = Pt(11)

        # Komparycja
        komp = draft['komparycja']
        doc.add_paragraph(komp.get('oznaczenie_sadu', ''))
        doc.add_paragraph(f"Sygn. akt: {komp.get('sygnatura', '')}")
        doc.add_paragraph()
        doc.add_paragraph(komp.get('strony', ''))
        doc.add_paragraph()
        h = doc.add_paragraph()
        h.add_run(komp.get('oznaczenie_pisma', '')).bold = True
        doc.add_paragraph()

        # Petitum
        doc.add_paragraph().add_run('Wnoszę o:').bold = True
        for i, w in enumerate(draft['petitum'], 1):
            doc.add_paragraph(f"{i}. {w.get('tresc', '')}")
        doc.add_paragraph()

        # Uzasadnienie
        doc.add_paragraph().add_run('UZASADNIENIE').bold = True
        doc.add_paragraph()
        for sek in draft['uzasadnienie']:
            h = doc.add_paragraph()
            h.add_run(sek.get('tytul', '')).bold = True
            doc.add_paragraph(sek.get('tresc', ''))
            doc.add_paragraph()

        # Załączniki
        if draft.get('zalaczniki'):
            doc.add_paragraph().add_run('Załączniki:').bold = True
            for i, z in enumerate(draft['zalaczniki'], 1):
                doc.add_paragraph(f"{i}. {z}")

        doc.save(str(sciezka))
        return str(sciezka)
    except ImportError:
        # ── PRIORYTET 3: Markdown fallback ───────────────────────────────────
        md_sciezka = sciezka.with_suffix('.md')
        with open(md_sciezka, 'w', encoding='utf-8') as f:
            komp = draft['komparycja']
            f.write(f"{komp.get('oznaczenie_sadu', '')}\n\n")
            f.write(f"**Sygn. akt:** {komp.get('sygnatura', '')}\n\n")
            f.write(f"{komp.get('strony', '')}\n\n")
            f.write(f"# {komp.get('oznaczenie_pisma', '')}\n\n")
            f.write("## Wnoszę o:\n\n")
            for i, w in enumerate(draft['petitum'], 1):
                f.write(f"{i}. {w.get('tresc', '')}\n")
            f.write("\n## UZASADNIENIE\n\n")
            for sek in draft['uzasadnienie']:
                f.write(f"### {sek.get('tytul', '')}\n\n")
                f.write(f"{sek.get('tresc', '')}\n\n")
            if draft.get('zalaczniki'):
                f.write("**Załączniki:**\n\n")
                for i, z in enumerate(draft['zalaczniki'], 1):
                    f.write(f"{i}. {z}\n")
        return str(md_sciezka)


def cli():
    import argparse, json
    ap = argparse.ArgumentParser(description='DanacoDraft — kompilacja pisma')
    ap.add_argument('--root', required=True)
    ap.add_argument('--sygnatura', required=True)
    ap.add_argument('--draft-json', required=True,
                    help='Plik JSON z {profil_pisma, komparycja, petitum, uzasadnienie, zalaczniki?}')
    ap.add_argument('--generuj-docx', action='store_true')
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
            generuj_docx=args.generuj_docx,
            force=args.force,
        )
        print(json.dumps(wynik, ensure_ascii=False, indent=2))
        sys.exit(0)
    except DraftError as e:
        print(f"\n✗ {e}", file=sys.stderr)
        sys.exit(2)


if __name__ == '__main__':
    cli()
