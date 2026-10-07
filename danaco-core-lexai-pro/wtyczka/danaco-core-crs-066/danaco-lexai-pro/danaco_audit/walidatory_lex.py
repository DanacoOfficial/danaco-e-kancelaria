"""
Danaco LexAI Pro — danaco_audit/walidatory_lex.py
Walidatory anti-halucynacja podpięte do aktualnej bazy LEX (silnik 8.3.0).

Zamyka luki integracyjne wykryte w audycie v0.5.1:
  L1 — walidacja istnienia sygnatur w bazie LEX (orzecznictwo + linie)
  L3 — walidacja istnienia przepisów w bazie przepisów
  L4 — walidacja zgodności tezy z bazą (TEZA_MISMATCH)

Architektura:
  - Walidatory korzystają z LexNavigator (indeksy JSON + plik MD per orzeczenie)
  - Bezpośrednie wywołania w Gate 3 (gate3_prawo) audit.py
  - Tryb degradowany gdy baza niedostępna (zwraca OSTRZEŻENIA, nie blokady)
  - Statusy: VERIFIED / NOT_FOUND / TEZA_NIESPOJNA / NORMA_NOT_FOUND / DEGRADED

Zastępuje stary skrypty/walidator_orzecznictwa.py który szuka nieaktualnego
formatu LEX_SN_ORZECZNICTWO.md (z v8.2.x). Nowy walidator wykorzystuje
indeks_sygnatury.json + pojedyncze pliki MD z YAML front-matter (format v0.5.x).
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Optional

# Wzorce sygnatur sądowych (PL)
SYG_PATTERN = re.compile(
    r'\b([IVX]+\s+[A-Z]{1,4}[a-z]?(?:/[A-Z][a-z]*)?\s+\d+/\d{2,4})\b'
)

# Wzorce powołania przepisu
# Skróty muszą być dopasowywane od najdłuższych do najkrótszych żeby
# 'k.p.c.' nie kończył się jako 'k.p.' ani 'k.k.s.' jako 'k.k.'.
# Po skrócie wymagamy lookahead na: white-space, end-of-string, lub interpunkcja —
# nie można użyć '\b' bo kropka na końcu skrótu nie tworzy granicy słowa z EOS.
ART_PATTERN = re.compile(
    r'\bart\.\s*(\d+[a-z]?(?:\s*[§¶]\s*\d+[a-z]?)?(?:\s+pkt\s+\d+)?)'
    r'\s+(p\.p\.s\.a\.|k\.p\.c\.|k\.p\.k\.|k\.k\.s\.|k\.p\.a\.|k\.k\.w\.|k\.r\.o\.|k\.s\.h\.|'
    r'k\.k\.|k\.c\.|k\.p\.|UKSC|KKS|KKW|PPSA|KSH|KPK|KPC|KPA|KRO|KK|KC|KP)'
    r'(?=\s|$|[,;)])',
    re.IGNORECASE
)


def _normalize_sygnatura(s: str) -> str:
    """Normalizuj białe znaki w sygnaturze."""
    return re.sub(r'\s+', ' ', s).strip().upper().replace('  ', ' ')


def _parsuj_norme(norma: str) -> Optional[tuple[str, str]]:
    """
    Wyciągnij (kodeks_skrot, numer_artykulu) z normy typu "art. 286 § 1 k.k.".
    Zwraca None gdy norma nie pasuje do wzorca.
    """
    m = ART_PATTERN.search(norma)
    if not m:
        return None
    numer_art = re.sub(r'\s+', ' ', m.group(1)).strip()
    skrot_raw = m.group(2).upper().replace('.', '').replace(' ', '')
    # Mapowanie wariantów na skróty z bazy
    mapa_skrotow = {
        'KK': 'KK', 'KKK': 'KK',
        'KPK': 'KPK', 'KPKK': 'KPK',
        'KC': 'KC', 'KCC': 'KC',
        'KPC': 'KPC', 'KPCC': 'KPC',
        'KPA': 'KPA',
        'KKS': 'KKS',
        'KKW': 'KKW',
        'PPSA': 'PPSA',
        'KSH': 'KSH',
        'KP': 'KP',
        'KRO': 'KRO',
        'UKSC': 'UKSC',
    }
    skrot = mapa_skrotow.get(skrot_raw, skrot_raw)
    return (skrot, numer_art)


# ═════════════════════════════════════════════════════════════════════════════
# L1 + L4 — Walidacja sygnatur orzeczeń (z opcjonalną walidacją tezy)
# ═════════════════════════════════════════════════════════════════════════════

def _sygnatury_do_sprawdzenia(idx) -> list[tuple[str, str, dict]]:
    """Sygnatury z wzmocnień, subsumpcji i rejestru argumentów: (sygnatura, kontekst, źródło)."""
    do_sprawdzenia: list[tuple[str, str, dict]] = []
    wzm = idx.load('wzmocnienia') or {}
    for i, w in enumerate(wzm.get('lista', []), 1):
        if w.get('typ') == 'orzeczenie' and w.get('sygnatura'):
            do_sprawdzenia.append((w['sygnatura'], f'wzmocnienie #{i}', w))
    subs = idx.load('subsumpcje') or {}
    for i, s in enumerate(subs.get('lista', []), 1):
        for orz in s.get('cytowane_orzeczenia', []) or []:
            sig = orz.get('sygnatura') if isinstance(orz, dict) else orz
            if sig:
                do_sprawdzenia.append((sig, f'subsumpcja #{i}', orz if isinstance(orz, dict) else {}))
    rejestr = idx.load('rejestr_argumentow') or {}
    for i, arg in enumerate(rejestr.get('lista', []), 1):
        for sup in arg.get('lex_support', []) or []:
            sig = sup.get('sygnatura') if isinstance(sup, dict) else None
            if sig:
                do_sprawdzenia.append((sig, f'rejestr_argumentow #{i}', sup))
    return do_sprawdzenia


def _waliduj_orzecznictwo_pelna_baza(idx, navigator) -> list[dict]:
    """L1 + L4 na pełnej bazie Danaco LEX: istnienie sygnatury i wierność tezy."""
    problemy = []
    sprawdzone = set()
    for sig, kontekst, zrodlo in _sygnatury_do_sprawdzenia(idx):
        sig_norm = _normalize_sygnatura(sig)
        if (sig_norm, kontekst) in sprawdzone:
            continue
        sprawdzone.add((sig_norm, kontekst))
        if not navigator.orzeczenie_istnieje(sig):
            problemy.append({
                'severity': 'BLOK', 'kod': 'NOT_FOUND', 'sygnatura': sig, 'kontekst': kontekst,
                'opis': (f"Sygnatura '{sig}' nie istnieje w pełnej bazie Danaco LEX. "
                         f"Ryzyko halucynacji — usuń albo zastąp orzeczeniem z bazy."),
            })
            continue
        teza = ''
        if isinstance(zrodlo, dict):
            teza = zrodlo.get('teza') or zrodlo.get('cytat') or zrodlo.get('fragment') or ''
        if teza and len(teza) >= 30:
            ocena = navigator.wiernosc_cytatu(teza, sig)
            if str(ocena.get('status', '')).upper() not in ('WIERNY', 'DOSLOWNY', 'DOSŁOWNY', 'PARAFRAZA', 'ZGODNY'):
                problemy.append({
                    'severity': 'OSTRZ', 'kod': 'TEZA_NIESPOJNA', 'sygnatura': sig, 'kontekst': kontekst,
                    'opis': (f"Sygnatura '{sig}' istnieje w bazie, ale teza nie odpowiada treści "
                             f"orzeczenia (ocena: {ocena.get('status', ocena.get('blad', '?'))}). "
                             f"Cytat: '{teza[:80]}...'"),
                })
    return problemy


def waliduj_orzecznictwo(idx, navigator) -> list[dict]:
    """
    Sprawdza czy sygnatury w wzmocnieniach i subsumpcjach istnieją w bazie LEX.

    Args:
        idx: instancja DanacoIndex (z którego czytamy wzmocnienia / subsumpcje)
        navigator: instancja LexNavigator (z dostępem do indeksów)

    Zwraca listę problemów:
        [{'severity': 'BLOK'|'OSTRZ', 'kod': 'NOT_FOUND'|...,
          'sygnatura': str, 'kontekst': str, 'opis': str}]
    """
    problemy = []

    # Tryb degradowany — gdy baza niedostępna
    status = navigator.status_baz()
    if status['tryb'] == 'brak_baz':
        return [{
            'severity': 'BLOK',
            'kod': 'LEX_NIEDOSTEPNA',
            'sygnatura': '',
            'kontekst': '',
            'opis': ('Pełna baza Danaco LEX niedostępna — cytowanych orzeczeń nie da się '
                     'zweryfikować, a zapasowej bazy nie ma (07.10.2026).'),
        }]

    # Pełna baza Danaco LEX (e-kancelaria, od 07.10.2026): sygnatury i tezy sprawdza
    # się bezpośrednio w bazie, bez lokalnych indeksów JSON.
    if getattr(navigator, 'pelna_baza', False):
        return _waliduj_orzecznictwo_pelna_baza(idx, navigator)

    # Wczytaj indeks sygnatur (mapa sygnatura → ścieżka pliku MD)
    try:
        idx_syg = navigator._wczytaj_indeks('orzecznictwo_sygnatury') if hasattr(
            navigator, '_wczytaj_indeks') else {}
    except (KeyError, FileNotFoundError):
        idx_syg = {}

    # Fallback: spróbuj wczytać index_sygnatury.json bezpośrednio
    if not idx_syg:
        try:
            sciezka_idx = navigator.lex_root / 'orzecznictwo' / 'index_sygnatury.json'
            if sciezka_idx.exists():
                idx_syg = json.loads(sciezka_idx.read_text(encoding='utf-8'))
        except Exception:
            idx_syg = {}

    if not idx_syg:
        # Tylko jeśli tryb deklaruje brak baz, traktujemy jako DEGRADED.
        # W trybie 'pelny' / 'tylko_publiczne' z pustym indeksem to znaczy że
        # baza istnieje ale nie ma żadnych orzeczeń — wszystkie sygnatury z
        # input będą NOT_FOUND (co jest poprawne, nie DEGRADED).
        if status['tryb'] not in ('pelny', 'tylko_publiczne'):
            return [{
                'severity': 'OSTRZ',
                'kod': 'DEGRADED',
                'sygnatura': '',
                'kontekst': 'index_sygnatury.json',
                'opis': 'Indeks sygnatur niedostępny — walidacja pominięta.',
            }]

    # Zbiór sygnatur w bazie (znormalizowanych)
    sygnatury_w_bazie = {_normalize_sygnatura(s): pliki for s, pliki in idx_syg.items()}

    # Zbierz sygnatury z różnych źródeł stanu sprawy
    do_sprawdzenia: list[tuple[str, str, dict]] = []  # (sygnatura, kontekst, źródło_obj)

    # 1) wzmocnienia/lista
    wzm = idx.load('wzmocnienia') or {}
    for i, w in enumerate(wzm.get('lista', []), 1):
        if w.get('typ') == 'orzeczenie' and w.get('sygnatura'):
            do_sprawdzenia.append((w['sygnatura'], f'wzmocnienie #{i}', w))

    # 2) subsumpcje[].cytowane_orzeczenia (jeśli LLM tam wpisał)
    subs = idx.load('subsumpcje') or {}
    for i, s in enumerate(subs.get('lista', []), 1):
        for orz in s.get('cytowane_orzeczenia', []) or []:
            sig = orz.get('sygnatura') if isinstance(orz, dict) else orz
            if sig:
                do_sprawdzenia.append((sig, f'subsumpcja #{i}', orz if isinstance(orz, dict) else {}))

    # 3) rejestr_argumentow[].lex_support
    rejestr = idx.load('rejestr_argumentow') or {}
    for i, arg in enumerate(rejestr.get('lista', []), 1):
        for sup in arg.get('lex_support', []) or []:
            sig = sup.get('sygnatura') if isinstance(sup, dict) else None
            if sig:
                do_sprawdzenia.append((sig, f'rejestr_argumentow #{i}', sup))

    # Walidacja każdej sygnatury
    sprawdzone = set()  # deduplikacja
    for sig, kontekst, zrodlo in do_sprawdzenia:
        sig_norm = _normalize_sygnatura(sig)
        if (sig_norm, kontekst) in sprawdzone:
            continue
        sprawdzone.add((sig_norm, kontekst))

        if sig_norm not in sygnatury_w_bazie:
            problemy.append({
                'severity': 'BLOK',
                'kod': 'NOT_FOUND',
                'sygnatura': sig,
                'kontekst': kontekst,
                'opis': (f"Sygnatura '{sig}' nie istnieje w bazie LEX (orzecznictwo). "
                         f"Ryzyko halucynacji LLM. Zweryfikuj w LEX/Legalis lub usuń."),
            })
            continue

        # L4 — walidacja tezy (jeśli źródło podaje teza)
        teza_zadeklarowana = ''
        if isinstance(zrodlo, dict):
            teza_zadeklarowana = (
                zrodlo.get('teza') or zrodlo.get('cytat') or
                zrodlo.get('fragment') or ''
            )

        if teza_zadeklarowana and len(teza_zadeklarowana) >= 30:
            # Wczytaj plik MD i sprawdź czy fragment występuje
            sciezki = sygnatury_w_bazie[sig_norm]
            znaleziono = False
            for sciezka_wzgl in sciezki:
                try:
                    pelna = navigator.lex_root / 'orzecznictwo' / sciezka_wzgl
                    if not pelna.exists():
                        continue
                    tekst_mb = pelna.read_text(encoding='utf-8', errors='ignore').lower()
                    # Heurystyka: pierwsze 60 znaków tezy zadeklarowanej powinno wystąpić
                    fragment = teza_zadeklarowana[:60].lower().strip()
                    if fragment in tekst_mb:
                        znaleziono = True
                        break
                except Exception:
                    continue

            if not znaleziono:
                problemy.append({
                    'severity': 'OSTRZ',
                    'kod': 'TEZA_NIESPOJNA',
                    'sygnatura': sig,
                    'kontekst': kontekst,
                    'opis': (f"Sygnatura '{sig}' istnieje w bazie, ale zadeklarowana teza/fragment "
                             f"nie pasuje do treści orzeczenia. Sprawdź czy cytat jest dokładny. "
                             f"Cytat: '{teza_zadeklarowana[:80]}...'"),
                })

    return problemy


# ═════════════════════════════════════════════════════════════════════════════
# L3 — Walidacja istnienia przepisów
# ═════════════════════════════════════════════════════════════════════════════

def waliduj_przepisy(idx, navigator) -> list[dict]:
    """
    Sprawdza czy norma_prawna w subsumpcjach wskazuje na realny artykuł kodeksu
    obecnego w bazie przepisów.

    Strategia: wyciąga (kodeks, numer_art) z normy → sprawdza
    LexNavigator.pokaz_artykul() (zwraca pustą wartość gdy art. nie istnieje).
    """
    problemy = []

    status = navigator.status_baz()
    if status['tryb'] == 'brak_baz':
        return [{
            'severity': 'BLOK',
            'kod': 'LEX_NIEDOSTEPNA',
            'norma': '',
            'kontekst': '',
            'opis': 'Pełna baza Danaco LEX niedostępna — istnienia przepisów nie da się sprawdzić.',
        }]

    kodeksy_dostepne = set(navigator.lista_kodeksow())

    subs = idx.load('subsumpcje') or {}
    sprawdzone = set()

    for i, s in enumerate(subs.get('lista', []), 1):
        norma = (s.get('norma_prawna') or '').strip()
        if not norma:
            continue

        klucz = norma.lower()
        if klucz in sprawdzone:
            continue
        sprawdzone.add(klucz)

        parsed = _parsuj_norme(norma)
        if not parsed:
            problemy.append({
                'severity': 'OSTRZ',
                'kod': 'NIEPARSOWALNA',
                'norma': norma,
                'kontekst': f'subsumpcja #{i}',
                'opis': (f"Norma '{norma}' nie pasuje do wzorca 'art. X k.X.'. "
                         f"Sprawdź zapis (np. 'art. 286 § 1 k.k.')."),
            })
            continue

        skrot, numer_art = parsed

        # Czy kodeks w ogóle istnieje w bazie?
        if skrot not in kodeksy_dostepne:
            problemy.append({
                'severity': 'OSTRZ',
                'kod': 'KODEKS_NIEZNANY',
                'norma': norma,
                'kontekst': f'subsumpcja #{i}',
                'opis': (f"Kodeks '{skrot}' (z normy '{norma}') nie znajduje się "
                         f"w bazie ({len(kodeksy_dostepne)} kodeksów). "
                         f"Walidacja istnienia artykułu pominięta."),
            })
            continue

        # Sprawdź czy artykuł istnieje
        try:
            tresc = navigator.pokaz_artykul(skrot, numer_art)
        except Exception:
            tresc = None

        # pokaz_artykul zwraca string '[Nie znaleziono art. X w Y.md]' gdy art. nie istnieje
        tresc_str = str(tresc or '').strip()
        nie_istnieje = (
            not tresc_str
            or len(tresc_str) < 10
            or 'nie znaleziono' in tresc_str.lower()
            or 'nie znaleziono' in tresc_str[:80].lower()
        )

        if nie_istnieje:
            problemy.append({
                'severity': 'BLOK',
                'kod': 'NORMA_NOT_FOUND',
                'norma': norma,
                'kontekst': f'subsumpcja #{i}',
                'opis': (f"Artykuł '{numer_art}' nie istnieje w kodeksie {skrot} "
                         f"(baza ma {skrot} ale nie ma takiego art.). "
                         f"Ryzyko halucynacji LLM — zweryfikuj norme."),
            })

    return problemy


# ═════════════════════════════════════════════════════════════════════════════
# L2 — Deep-lint pisma (markery hipotez + wewnętrzne)
# ═════════════════════════════════════════════════════════════════════════════

def waliduj_pismo_deep(idx) -> list[dict]:
    """
    Wczytuje skompilowane pismo z DanacoIndex i wywołuje walidator_pisma.lint().
    Zwraca markery halucynacji jako blokujące, hedging jako ostrzeżenia.
    """
    problemy = []

    draft = idx.load('draft_pisma') or {}
    if not draft:
        return [{
            'severity': 'OSTRZ',
            'kod': 'NO_DRAFT',
            'opis': 'draft_pisma nie istnieje w vault — Gate 4 deep-lint pominięty.',
        }]

    # Próba ekstrakcji tekstu pisma — różne formaty
    tekst_pisma = ''
    if isinstance(draft, dict):
        # Sklej wszystkie sekcje pisma
        for klucz in ('komparycja', 'petitum', 'wstep', 'wnioski',
                      'uzasadnienie', 'konkluzja', 'zalaczniki', 'pelny_tekst'):
            wartosc = draft.get(klucz)
            if isinstance(wartosc, str):
                tekst_pisma += wartosc + '\n\n'
            elif isinstance(wartosc, list):
                tekst_pisma += '\n'.join(str(x) for x in wartosc) + '\n\n'
            elif isinstance(wartosc, dict):
                tekst_pisma += json.dumps(wartosc, ensure_ascii=False) + '\n\n'

    if not tekst_pisma.strip():
        return [{
            'severity': 'OSTRZ',
            'kod': 'EMPTY_DRAFT',
            'opis': 'draft_pisma jest pusty — nic do zwalidowania.',
        }]

    # Wywołaj walidator_pisma z katalogu skrypty/
    try:
        sys.path.insert(0, str(Path(__file__).parent.parent / 'skrypty'))
        from walidator_pisma import lint as lint_pismo  # type: ignore
    except ImportError as e:
        return [{
            'severity': 'OSTRZ',
            'kod': 'WALIDATOR_UNAVAILABLE',
            'opis': f'walidator_pisma niedostępny: {e}. Deep-lint pominięty.',
        }]

    wynik = lint_pismo(tekst_pisma, strict=False)
    issues = wynik.get('issues', [])

    # Mapowanie typów na severity
    BLOKUJACE_TYPY = {
        'hipoteza_in_pleading',  # markery HIPOTEZA_*
        'doc_id_in_pleading',     # D001, AR-1
        'internal_marker',        # LEX_SN_ORZECZNICTWO, Gate 0-4
    }

    for it in issues:
        typ = it.get('type', '')
        severity = 'BLOK' if typ in BLOKUJACE_TYPY else 'OSTRZ'
        problemy.append({
            'severity': severity,
            'kod': typ.upper(),
            'opis': it.get('desc', ''),
        })

    return problemy


# ═════════════════════════════════════════════════════════════════════════════
# Wrapper — wywołanie wszystkich walidatorów (do użytku w audit.py)
# ═════════════════════════════════════════════════════════════════════════════

def waliduj_lex_trace(idx, navigator) -> list[dict]:
    """
    LEX_TRACE (8.3.4): sprawdza, że każde cytowanie w piśmie ma
    odpowiadający trace wywołania nawigatora.
    
    Cytowanie sygnatury bez wywołania nawigatora == prawdopodobna halucynacja
    (sygnatura wzięta z pamięci modelu, nie z bazy LEX).
    
    Strategia:
        1. Wyciągnij wszystkie sygnatury orzeczeń + przepisów cytowane w
           treści draft_pisma (uzasadnienie, petitum)
        2. Dla każdej sprawdź czy w navigator.trace istnieje wpis
           o znajdz_orzeczenia_dla_przepisu / pokaz_artykul / wzmocnij
           który mógł zwrócić tę sygnaturę / przepis
        3. Cytowania bez trace → ostrzeżenie BRAK_TRACE_LEX (ŚREDNIE)
    
    Walidator jest **OSTRZEŻENIEM** (nie blokadą), bo:
        - vault może być wczytany z poprzedniej sesji (trace się resetuje)
        - operator mógł celowo wstawić sygnaturę z dokumentu klienta
    Twardą blokadą pozostaje `waliduj_orzecznictwo` (sprawdza ISTNIENIE w bazie).
    LEX_TRACE jest sygnałem dodatkowym dla red flag scenariuszy.
    
    Args:
        idx: DanacoIndex sprawy (z draft_pisma)
        navigator: LexNavigator z wypełnionym trace[]
    
    Returns:
        Lista problemów (severity='OSTRZ', kod='BRAK_TRACE_LEX')
    """
    problemy = []

    # Tryb degradowany: brak nawigatora albo trace pusty (nie używany w pipeline)
    trace = getattr(navigator, 'trace', None)
    if trace is None:
        return [{
            'severity': 'OSTRZ',
            'kod': 'TRACE_NIEDOSTEPNY',
            'kontekst': '',
            'opis': ('LexNavigator nie obsługuje trace (wersja < 8.3.4). '
                     'Aktualizuj nawigator albo wyłącz walidator.'),
        }]

    if not trace:
        # Trace pusty — pipeline mógł użyć cached vault bez wywołań nawigatora
        return [{
            'severity': 'OSTRZ',
            'kod': 'TRACE_PUSTY',
            'kontekst': '',
            'opis': ('navigator.trace pusty — żadne wywołanie pobrania danych z bazy LEX '
                     'nie zostało wykonane w bieżącej sesji. To może oznaczać że '
                     'cytowania pochodzą z poprzedniej sesji albo z pamięci modelu.'),
        }]

    # Wyciągnij draft pisma
    try:
        draft = idx.load('draft_pisma')
    except Exception:
        return [{
            'severity': 'OSTRZ',
            'kod': 'BRAK_DRAFTU',
            'kontekst': '',
            'opis': 'draft_pisma nie istnieje w vault — pomijam walidację trace.',
        }]

    if not draft:
        return []

    # Zbierz całą treść pisma
    teksty = []
    for sek in (draft.get('uzasadnienie') or []):
        if isinstance(sek, dict):
            teksty.append(sek.get('tresc', ''))
    for w in (draft.get('petitum') or []):
        if isinstance(w, dict):
            teksty.append(w.get('tresc', ''))
    pelny_tekst = '\n'.join(teksty)

    # Wyciągnij wszystkie sygnatury i przepisy z treści
    cytowane_sygnatury = set(SYG_PATTERN.findall(pelny_tekst))
    cytowane_normy = set()
    for m in ART_PATTERN.finditer(pelny_tekst):
        norma = m.group(0)
        cytowane_normy.add(norma)

    # Dla każdej sygnatury — sprawdź czy w trace
    for sygn in cytowane_sygnatury:
        sygn_norm = _normalize_sygnatura(sygn)
        # Sygnatura może pojawić się w trace przez:
        # - znajdz_orzeczenia_dla_przepisu → wynik zawiera ścieżkę z sygnaturą
        # - wzmocnij.orzeczenie → args == sygnatura
        ma_trace = any(
            (w.get('metoda') == 'wzmocnij.orzeczenie' and
             _normalize_sygnatura(w.get('args', '')) == sygn_norm)
            for w in trace
        )
        if not ma_trace:
            # Heurystyka miękka: jeśli w trace było jakieś znajdz_orzeczenia/wzmocnij,
            # to OK (nawigator mógł zwrócić tę sygnaturę)
            ma_jakies_szukanie = any(
                w.get('metoda') in ('znajdz_orzeczenia_dla_przepisu', 'wzmocnij')
                for w in trace
            )
            if not ma_jakies_szukanie:
                problemy.append({
                    'severity': 'OSTRZ',
                    'kod': 'BRAK_TRACE_LEX',
                    'kontekst': f'sygnatura w piśmie: {sygn}',
                    'opis': (f"Sygnatura '{sygn}' cytowana w piśmie, ale nie wykryto "
                             f"wywołania nawigatora dla niej. Możliwa halucynacja "
                             f"(model zacytował z pamięci, nie z bazy)."),
                })

    # Dla każdej normy — sprawdź czy pokaz_artykul był wywołany
    for norma in cytowane_normy:
        parsed = _parsuj_norme(norma)
        if not parsed:
            continue
        kodeks, art_num = parsed
        # Sprawdź czy w trace jest pokaz_artykul z tym kodeksem i numerem
        # albo wzmocnij/znajdz_orzeczenia_dla_przepisu z tą normą
        klucz = f'{kodeks}:{art_num.split("§")[0].strip()}'
        ma_pokaz = any(
            w.get('metoda') == 'pokaz_artykul' and
            w.get('args', '').upper().startswith(kodeks)
            for w in trace
        )
        ma_wzmocnij = any(
            w.get('metoda') in ('wzmocnij', 'znajdz_orzeczenia_dla_przepisu') and
            kodeks.lower() in w.get('args', '').lower().replace('.', '').replace(' ', '')
            for w in trace
        )
        if not ma_pokaz and not ma_wzmocnij:
            problemy.append({
                'severity': 'OSTRZ',
                'kod': 'BRAK_TRACE_PRZEPIS',
                'kontekst': f'norma w piśmie: {norma}',
                'opis': (f"Norma '{norma}' cytowana w piśmie, ale nie wykryto "
                         f"wywołania pokaz_artykul('{kodeks}', ...) ani "
                         f"znajdz_orzeczenia('{norma}'). Operator nie potwierdził "
                         f"brzmienia z bazy LEX."),
            })

    return problemy


def walidatory_pelne(idx, navigator=None) -> dict:
    """
    Wywołuje wszystkie walidatory anty-halucynacja.
    Zwraca dict z listami problemów per walidator i flagą czy są blokady.
    """
    if navigator is None:
        try:
            sys.path.insert(0, str(Path(__file__).parent.parent))
            from danaco_lex.navigator import LexNavigator  # type: ignore
            navigator = LexNavigator()
        except Exception as e:
            return {
                'orzecznictwo': [],
                'przepisy': [],
                'pismo': [],
                'lex_trace': [],
                'blokady': 0,
                'ostrzezenia': 0,
                'error': f'Nie można utworzyć LexNavigator: {e}',
            }

    orz = waliduj_orzecznictwo(idx, navigator)
    przep = waliduj_przepisy(idx, navigator)
    pis = waliduj_pismo_deep(idx)
    trace_p = waliduj_lex_trace(idx, navigator)

    wszystkie = orz + przep + pis + trace_p
    blokady = sum(1 for p in wszystkie if p.get('severity') == 'BLOK')
    ostrzezenia = sum(1 for p in wszystkie if p.get('severity') == 'OSTRZ')

    return {
        'orzecznictwo': orz,
        'przepisy': przep,
        'pismo': pis,
        'lex_trace': trace_p,
        'blokady': blokady,
        'ostrzezenia': ostrzezenia,
    }
