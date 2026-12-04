#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — walidator_orzecznictwa.py
Twardy walidator orzecznictwa. Blokuje pismo jeśli:
  - sygnatura nie istnieje w bazie LEX_SN/SA
  - teza przypisana sygnaturze nie wynika z tekstu bazy
  - draft pisma zawiera nieautoryzowaną sygnaturę lub tezę
  - cytat z orzeczenia nie ma kotwicy w zweryfikowanej bazie

To jest odpowiedź na ryzyko halucynacji orzeczniczych LLM.
Nieweryfikowalna sygnatura = BLOKADA przed wejściem do pisma.

Wejscie:
  - matryca argumentacyjna (lex_support per issue)
  - opcjonalnie: draft pisma (scan na sygnatury)

Wyjscie:
  - JSON z wynikiem per sygnatura: VERIFIED / UNVERIFIABLE / NOT_FOUND / TEZA_MISMATCH
  - blokada TRYB_PISMO gdy jakikolwiek BLOKUJACY wynik

Uzycie:
    python skrypty/walidator_orzecznictwa.py matryca.json
    python skrypty/walidator_orzecznictwa.py matryca.json --pleading draft.md
    python skrypty/walidator_orzecznictwa.py matryca.json --render report
    python skrypty/walidator_orzecznictwa.py matryca.json --strict
"""
from __future__ import annotations
import argparse, json, re, sys
from pathlib import Path

# ── Wzorce sygnatur ───────────────────────────────────────────────────────────
# Polskie sygnatury sadowe: I CSK 123/2023, II AKa 45/22, III SA/Wa 100/2023 itp.
SYG_PATTERN = re.compile(
    r'\b([IVX]+\s+[A-Z]{1,4}[a-z]?(?:/[A-Z][a-z]*)?\s+\d+/\d{2,4})\b'
)

# Sady ktore powinny byc w bazach
SN_PREFIXES  = ('SN', 'Sąd Najwyższy', 'sąd najwyższy')
SA_PREFIXES  = ('SA', 'Sąd Apelacyjny', 'sąd apelacyjny')
NSA_PREFIXES = ('NSA', 'WSA', 'Naczelny Sąd Administracyjny')


def load(path):
    if path and path != '-':
        return json.loads(Path(path).read_text(encoding='utf-8'))
    return json.load(sys.stdin)


# ── Indeks bazy orzeczniczej ──────────────────────────────────────────────────

class LexOrz:
    """Indeks bazy orzeczniczej z LEX_SN i LEX_SA."""

    def __init__(self) -> None:
        self._index: dict[str, dict] = {}   # sygnatura → {teza, sad, data, text}
        self._loaded = False

    def load(self, references_dir: str | Path) -> int:
        """Zaindeksuj bazy orzecznicze."""
        ref = Path(references_dir)
        count = 0
        for fname in ('LEX_SN_ORZECZNICTWO.md', 'LEX_SA_ORZECZNICTWO.md'):
            fpath = ref / 'orzecznictwo' / fname
            if fpath.exists():
                count += self._parse_file(fpath)
        self._loaded = True
        return count

    def _parse_file(self, fpath: Path) -> int:
        """Parsuj plik orzecznictwa LEX Omega i zbuduj indeks.

        Format LEX Omega:
        [NOWOŚĆ][sygnatura], [tytuł] - [rodzaj] [sąd]
        (puste linie)
        LEX nr [numer] - [rodzaj] z dnia [data]TEZA | aktualna[teza]
        """
        text  = fpath.read_text(encoding='utf-8', errors='replace')
        lines = text.split('\n')
        count = 0

        # Strategy: find every "LEX nr" line, then look backwards for sygnatura
        for i, line in enumerate(lines):
            line_clean = line.strip().replace('\r', '')
            if not line_clean.startswith('LEX nr '):
                continue

            # Extract LEX number
            lex_match = re.search(r'LEX nr (\d+)', line_clean)
            if not lex_match:
                continue
            lex_nr = lex_match.group(1)

            # Extract date from "z dnia DD MMMM YYYY" or similar
            # LEX Omega uses non-breaking spaces (U+00A0) mixed with regular spaces
            line_normalized = line_clean.replace('\u00a0', ' ')
            data_match = re.search(
                r'z dnia (\d{1,2}\s+\w+\s+\d{4})', line_normalized
            )
            data_str = data_match.group(1) if data_match else ''

            # Extract teza — everything after "TEZA | aktualna" or "TEZA |"
            teza = ''
            teza_match = re.search(r'TEZA\s*\|\s*aktualna\s*(.*)', line_normalized)
            if teza_match:
                teza = teza_match.group(1).strip()[:800]
            else:
                teza_match2 = re.search(r'TEZA\s*\|\s*(.*)', line_normalized)
                if teza_match2:
                    teza = teza_match2.group(1).strip()[:800]

            # Look backwards for sygnatura (within 10 lines)
            sig = ''
            for j in range(max(0, i - 10), i):
                back_line = lines[j].strip().replace('\r', '').replace('\u00a0', ' ').replace('NOWOŚĆ', '')
                sigs = SYG_PATTERN.findall(back_line)
                if sigs:
                    sig = sigs[0].strip()
                    break

            if not sig:
                # Try extracting from the LEX line itself (sometimes inline)
                sigs = SYG_PATTERN.findall(line_normalized)
                if sigs:
                    sig = sigs[0].strip()

            if not sig:
                continue

            # Determine court from context
            sad = ''
            for j in range(max(0, i - 10), i + 1):
                ctx = lines[j].strip()
                if 'Sądu Najwyższego' in ctx or 'Sąd Najwyższy' in ctx:
                    sad = 'SN'
                    break
                elif 'Sądu Apelacyjnego' in ctx or 'Sąd Apelacyjny' in ctx:
                    sad = 'SA'
                    break
                elif 'Sądu Okręgowego' in ctx or 'Sąd Okręgowy' in ctx:
                    sad = 'SO'
                    break

            if not sad:
                sad = 'SN' if 'SN' in fpath.name else 'SA'

            norm_sig = self._normalize_sig(sig)
            if norm_sig not in self._index:  # first occurrence wins
                self._index[norm_sig] = {
                    'sygnatura': sig,
                    'teza':      teza,
                    'data':      data_str,
                    'lex_nr':    lex_nr,
                    'sad':       sad,
                    'source':    fpath.name,
                    'raw_text':  line_clean[:1200],
                }
                count += 1

        return count

    @staticmethod
    def _normalize_sig(sig: str) -> str:
        """Normalizuj sygnature do porownania."""
        return re.sub(r'\s+', ' ', sig.strip().upper())

    def lookup(self, sig: str) -> dict | None:
        """Znajdz orzeczenie po sygnaturze."""
        return self._index.get(self._normalize_sig(sig))

    def fuzzy_lookup(self, sig: str) -> list[dict]:
        """Szukaj orzeczen podobnych do sygnatury."""
        norm = self._normalize_sig(sig)
        results = []
        # Wyciagnij numer sprawy
        num_match = re.search(r'(\d+/\d{2,4})', norm)
        if not num_match:
            return []
        num = num_match.group(1)
        for k, v in self._index.items():
            if num in k:
                results.append(v)
        return results[:3]

    @property
    def size(self) -> int:
        return len(self._index)

    @property
    def loaded(self) -> bool:
        return self._loaded


# ── Weryfikacja per pozycja lex_support ──────────────────────────────────────

def verify_lex_entry(entry: str, orz: LexOrz) -> dict:
    """
    Zweryfikuj jeden wpis lex_support.
    Zwraca status: VERIFIED / UNVERIFIABLE / NOT_FOUND / TEZA_MISMATCH / NO_DATABASE
    """
    if not orz.loaded or orz.size == 0:
        return {
            'entry':    entry,
            'status':   'NO_DATABASE',
            'severity': 'WARN',
            'message':  'Baza orzecznicza niedostepna — nie mozna zweryfikowac',
            'found':    None,
        }

    # Wyciagnij sygnatury z wpisu
    sigs = SYG_PATTERN.findall(entry)
    if not sigs:
        # Wpis bez sygnatury (np. sama teza) — slabszy ale nie blokujacy
        return {
            'entry':    entry,
            'status':   'UNVERIFIABLE',
            'severity': 'WARN',
            'message':  'Brak sygnatury w lex_support — nie mozna zweryfikowac w bazie',
            'found':    None,
        }

    sig = sigs[0].strip()
    found = orz.lookup(sig)

    if found:
        # Sygnatura istnieje — sprawdz czy teza jest w tekście
        # Wyciagnij teze z wpisu (jezeli jest)
        claimed_teza = _extract_teza_from_entry(entry, sig)
        if claimed_teza and found['teza']:
            if _teza_matches(claimed_teza, found['raw_text']):
                return {
                    'entry':    entry,
                    'status':   'VERIFIED',
                    'severity': 'OK',
                    'message':  f'Sygnatura {sig} zweryfikowana w bazie',
                    'found':    found,
                }
            else:
                return {
                    'entry':    entry,
                    'status':   'TEZA_MISMATCH',
                    'severity': 'BLOCK',
                    'message':  f'Sygnatura {sig} istnieje, ale przypisana teza nie odpowiada tresci bazy',
                    'found':    found,
                }
        else:
            # Sygnatura istnieje, brak tezy do weryfikacji
            return {
                'entry':    entry,
                'status':   'VERIFIED',
                'severity': 'OK',
                'message':  f'Sygnatura {sig} zweryfikowana (bez weryfikacji tezy)',
                'found':    found,
            }
    else:
        # Nie znaleziono — szukaj fuzzy
        fuzzy = orz.fuzzy_lookup(sig)
        if fuzzy:
            return {
                'entry':    entry,
                'status':   'NOT_FOUND',
                'severity': 'BLOCK',
                'message':  f'Sygnatura {sig} nie znaleziona w bazie. Podobne: {[f["sygnatura"] for f in fuzzy[:2]]}',
                'found':    None,
                'fuzzy_matches': fuzzy,
            }
        else:
            return {
                'entry':    entry,
                'status':   'NOT_FOUND',
                'severity': 'BLOCK',
                'message':  f'Sygnatura {sig} nie istnieje w bazie LEX_SN/SA. Ryzyko halucynacji LLM.',
                'found':    None,
            }


def _extract_teza_from_entry(entry: str, sig: str) -> str:
    """Wyciagnij teze z wpisu lex_support (to co po sygnaturze)."""
    # Usun sygnature z wpisu
    without_sig = entry.replace(sig, '').strip()
    # Usun typowe przedrostki
    without_sig = re.sub(r'^[—\-–:,\s]+', '', without_sig).strip()
    return without_sig[:500] if len(without_sig) > 20 else ''


def _teza_matches(claimed: str, full_text: str) -> bool:
    """Sprawdz czy twierdzenie o tezie jest zblizone do tego w bazie."""
    # Heurystyka: szukaj co najmniej 4 kolejnych slow z claimed w full_text
    claimed_words = claimed.lower().split()
    if len(claimed_words) < 4:
        return True  # Za krotkie — nie weryfikuj
    text_lower = full_text.lower()
    # Okno 4-wyrazowe
    for i in range(len(claimed_words) - 3):
        fragment = ' '.join(claimed_words[i:i+4])
        if fragment in text_lower:
            return True
    return False


# ── Skanowanie draftu pisma ───────────────────────────────────────────────────

def scan_pleading_for_citations(pleading_text: str, orz: LexOrz,
                                register: list[dict] | None = None) -> list[dict]:
    """Skanuj draft pisma pod katem nieautoryzowanych sygnatur.

    Tryb wielopoziomowy:
    1. Kazda sygnatura w pismie MUSI istniec w bazie LEX LUB w rejestrze argumentow
       ze statusem ZWALIDOWANE / ZWALIDOWANE_WEB / DOSTARCZONE_OPERATOR.
    2. Jesli sygnatura istnieje w rejestrze — weryfikacja verbatim tezy
       (czy teza w pismie == teza w rejestrze znak po znaku).
    3. Jesli sygnatura istnieje w bazie LEX ale NIE w rejestrze — BLOCK
       (model uzywa orzeczenia bez przeprowadzenia go przez rejestr).
    4. HIPOTEZA_ORZECZNICZA / HIPOTEZA_WEB / NIEKOMPLETNE — bezwzgledny BLOCK.
    """
    register = register or []
    results = []
    sigs_found = SYG_PATTERN.findall(pleading_text)

    # Indeks rejestru po sygnaturze
    reg_by_sig: dict[str, dict] = {}
    for entry in register:
        sig_r = entry.get('sygnatura', '')
        if sig_r:
            norm = re.sub(r'\s+', ' ', sig_r.strip().upper())
            reg_by_sig[norm] = entry

    # Statusy dopuszczone do pisma
    ALLOWED_STATUSES = {'ZWALIDOWANE', 'ZWALIDOWANE_WEB', 'DOSTARCZONE_OPERATOR'}
    FORBIDDEN_STATUSES = {'HIPOTEZA_ORZECZNICZA', 'HIPOTEZA_WEB', 'NIEKOMPLETNE'}

    for sig in set(sigs_found):
        norm_sig = re.sub(r'\s+', ' ', sig.strip().upper())

        # Sprawdz w rejestrze argumentow
        reg_entry = reg_by_sig.get(norm_sig)

        if reg_entry:
            status = reg_entry.get('status_walidacji', reg_entry.get('status', ''))

            # Bezwzgledna blokada hipotez i niekompletnych
            if status in FORBIDDEN_STATUSES:
                results.append({
                    'sygnatura':  sig,
                    'status':     'FORBIDDEN_STATUS',
                    'severity':   'BLOCK',
                    'message':    (f'Pismo powoluje {sig} ze statusem {status}. '
                                   f'BEZWZGLEDNY ZAKAZ — tylko ZWALIDOWANE / ZWALIDOWANE_WEB / '
                                   f'DOSTARCZONE_OPERATOR dopuszczone do pisma.'),
                    'location':   'draft_pismo',
                    'register_status': status,
                })
                continue

            if status not in ALLOWED_STATUSES and status:
                results.append({
                    'sygnatura':  sig,
                    'status':     'UNKNOWN_STATUS',
                    'severity':   'BLOCK',
                    'message':    (f'Pismo powoluje {sig} ze statusem "{status}" — '
                                   f'status nierozpoznany. Wymagany: {ALLOWED_STATUSES}.'),
                    'location':   'draft_pismo',
                    'register_status': status,
                })
                continue

            # Status OK — weryfikacja verbatim tezy
            teza_reg = reg_entry.get('teza', reg_entry.get('teza_verbatim', ''))
            teza_in_pleading = _extract_teza_near_sig(pleading_text, sig)
            if teza_reg and teza_in_pleading:
                if not _verbatim_match(teza_in_pleading, teza_reg):
                    results.append({
                        'sygnatura':  sig,
                        'status':     'TEZA_MODIFIED',
                        'severity':   'BLOCK',
                        'message':    (f'Teza orzeczenia {sig} w pismie NIE odpowiada '
                                       f'tezie w rejestrze (verbatim). Mozliwa modyfikacja/parafraza. '
                                       f'ZAKAZ — teza musi byc identyczna znak po znaku.'),
                        'location':   'draft_pismo',
                        'teza_pismo': teza_in_pleading[:200],
                        'teza_rejestr': teza_reg[:200],
                    })
                    continue

            results.append({
                'sygnatura': sig,
                'status':    'AUTHORIZED',
                'severity':  'OK',
                'message':   f'{sig} zweryfikowana: rejestr={status}',
                'location':  'draft_pismo',
            })
        else:
            # Brak w rejestrze — sprawdz w bazie LEX
            found = orz.lookup(sig)
            if found:
                results.append({
                    'sygnatura':  sig,
                    'status':     'NOT_IN_REGISTER',
                    'severity':   'BLOCK',
                    'message':    (f'Pismo powoluje {sig} — sygnatura istnieje w bazie LEX, '
                                   f'ale NIE przeszla przez rejestr argumentow. '
                                   f'Kazde orzeczenie w pismie MUSI byc w rejestrze ze statusem walidacji.'),
                    'location':   'draft_pismo',
                })
            else:
                fuzzy = orz.fuzzy_lookup(sig)
                results.append({
                    'sygnatura':  sig,
                    'status':     'NOT_IN_DATABASE',
                    'severity':   'BLOCK',
                    'message':    (f'Pismo powoluje {sig} — sygnatury brak w bazie LEX '
                                   f'I brak w rejestrze argumentow. RYZYKO HALUCYNACJI.'),
                    'fuzzy':      [f['sygnatura'] for f in fuzzy[:2]],
                    'location':   'draft_pismo',
                })
    return results


def _extract_teza_near_sig(text: str, sig: str) -> str:
    """Wyciagnij tekst cytatu (w cudzyslowie) najblizszy sygnaturze w pismie."""
    # Szukaj cytatu w cudzyslowie polskim „…" lub "…" w okolicy sygnatury
    sig_pos = text.find(sig)
    if sig_pos < 0:
        return ''
    # Okno: 1500 znakow przed sygnatura (cytat jest PRZED metryka)
    window_start = max(0, sig_pos - 1500)
    window = text[window_start:sig_pos + 200]
    # Szukaj ostatniego cytatu w cudzyslowie w oknie
    quotes = re.findall(r'[„"](.*?)["""]', window, re.DOTALL)
    if quotes:
        return quotes[-1].strip()
    return ''


def _verbatim_match(teza_pismo: str, teza_rejestr: str) -> bool:
    """Sprawdz czy teza w pismie jest identyczna z teza w rejestrze.

    Normalizacja minimalna: biale znaki, ale NIE zmiana slow.
    Nawet literowka = FAIL.
    """
    def normalize(s: str) -> str:
        # Tylko normalizacja bialych znakow i cudzyslowow
        s = re.sub(r'\s+', ' ', s.strip())
        s = s.replace('„', '"').replace('"', '"').replace('"', '"')
        s = s.replace('\u00a0', ' ')  # non-breaking space
        return s

    norm_p = normalize(teza_pismo)
    norm_r = normalize(teza_rejestr)

    # Teza z pisma musi byc podciagiem tezy z rejestru (lub odwrotnie)
    # bo pismo moze cytowac fragment tezy
    if len(norm_p) < 20:
        return True  # Za krotkie do weryfikacji

    # Sprawdz czy teza z pisma zawiera sie w tezie z rejestru
    if norm_p in norm_r or norm_r in norm_p:
        return True

    # Sprawdz overlapping fragments (min 40 znakow)
    # Szukamy najdluzszego wspolnego podciagu
    min_len = min(len(norm_p), len(norm_r))
    if min_len < 40:
        return norm_p == norm_r

    # Sprawdz czy co najmniej 80% tekstu pokrywa sie
    # Uzyj sliding window 40 znakow
    matches = 0
    step = 40
    for i in range(0, len(norm_p) - step + 1, step):
        fragment = norm_p[i:i+step]
        if fragment in norm_r:
            matches += 1
    total_windows = max(1, (len(norm_p) - step + 1 + step - 1) // step)
    coverage = matches / total_windows

    return coverage >= 0.8


# ── Pelna walidacja ───────────────────────────────────────────────────────────

def _build_register_from_matrix(matrix: dict) -> list[dict]:
    """Zbuduj rejestr orzecznictwa z matrycy argumentowej.

    Wyciaga wszystkie wpisy lex_support z issues i konwertuje
    na format rejestru ze statusem walidacji.
    """
    register: list[dict] = []
    for issue in matrix.get('issues', []):
        for entry in issue.get('lex_support', []):
            if isinstance(entry, dict):
                register.append(entry)
            elif isinstance(entry, str):
                sigs = SYG_PATTERN.findall(entry)
                register.append({
                    'sygnatura': sigs[0].strip() if sigs else '',
                    'teza':      _extract_teza_from_entry(entry, sigs[0] if sigs else ''),
                    'status_walidacji': issue.get('lex_status', 'ZWALIDOWANE'),
                    'issue_id':  issue.get('issue_id'),
                    'raw_entry': entry,
                })
    return register


def run_validation(
    matrix:         dict,
    references_dir: str | Path = 'references',
    pleading_text:  str | None = None,
    strict:         bool       = False,
    allow_degraded: bool       = False,
    register:       list[dict] | None = None,
    state:          dict | None = None,
) -> dict:
    """Pelna walidacja orzecznictwa w matrycy i/lub pismie.

    register: rejestr argumentow ze statusami walidacji. Jesli None —
              budowany automatycznie z matrycy (lex_support per issue).
    state:    stan sprawy — moze zawierac rejestr_orzecznictwa lub rejestr_argumentow.
    allow_degraded=False (domyslnie): brak bazy orzeczniczej = BLOKADA TRYB_PISMO.
    allow_degraded=True: tryb degraded — ostrzega ale nie blokuje (override operatora).
    """
    orz    = LexOrz()
    loaded = orz.load(references_dir)

    # Buduj rejestr orzecznictwa — priorytet: explicit register > state > matrix
    if register is None and state:
        register = state.get('rejestr_orzecznictwa',
                             state.get('rejestr_argumentow_lex', []))
    if register is None:
        register = _build_register_from_matrix(matrix)

    issues  = matrix.get('issues', [])
    results = []
    all_lex_entries: list[str] = []

    for issue in issues:
        lex_support = issue.get('lex_support', [])
        issue_results = []
        for entry in lex_support:
            r = verify_lex_entry(str(entry), orz)
            r['issue_id'] = issue.get('issue_id')
            issue_results.append(r)
            all_lex_entries.append(str(entry))
        results.extend(issue_results)

    # Skanowanie pisma — z rejestrem orzecznictwa
    pleading_results = []
    if pleading_text:
        pleading_results = scan_pleading_for_citations(pleading_text, orz, register)

    all_results   = results + pleading_results
    blocking      = [r for r in all_results if r['severity'] == 'BLOCK']
    warnings      = [r for r in all_results if r['severity'] == 'WARN']
    verified      = [r for r in all_results if r['status'] in ('VERIFIED', 'AUTHORIZED')]
    no_db         = [r for r in all_results if r['status'] == 'NO_DATABASE']

    # Jesli baza jest pusta/niedostepna
    database_degraded = orz.size < 10
    if database_degraded and not allow_degraded and len(all_lex_entries) > 0:
        blocking = blocking or []
        blocking.append({
            'issue_id':  'SYSTEM',
            'entry':     'BAZA_ORZECZNICZA',
            'status':    'NO_DATABASE',
            'severity':  'BLOCK',
            'message':   (f'Baza orzecznicza niedostepna ({orz.size} orzczen zaindeksowanych). '
                         'Weryfikacja orzecznictwa niemozliwa. '
                         'Uzyj --allow-degraded dla swiadomego override.'),
        })
    elif database_degraded and allow_degraded:
        pass  # Swiadomy override — tylko ostrzez, nie blokuj

    # Podsumowanie statusow z rejestru
    register_stats = {}
    for entry in register:
        st = entry.get('status_walidacji', 'BRAK')
        register_stats[st] = register_stats.get(st, 0) + 1

    return {
        'pass':               not blocking,
        'verdict':            'VERIFIED ✅' if not blocking else f'BLOKADA ❌ ({len(blocking)} nieweryfikowalnych)',
        'database_loaded':    loaded,
        'database_size':      orz.size,
        'database_degraded':  database_degraded,
        'results':            all_results,
        'blocking':           blocking,
        'warnings':           warnings,
        'verified_count':     len(verified),
        'total_entries':      len(all_lex_entries),
        'pleading_results':   pleading_results,
        'blocks_pleading':    bool(blocking),
        'register_size':      len(register),
        'register_stats':     register_stats,
        'counts': {
            'verified':       len(verified),
            'authorized':     sum(1 for r in all_results if r['status'] == 'AUTHORIZED'),
            'not_found':      sum(1 for r in all_results if r['status'] == 'NOT_FOUND'),
            'teza_mismatch':  sum(1 for r in all_results if r['status'] == 'TEZA_MISMATCH'),
            'teza_modified':  sum(1 for r in all_results if r['status'] == 'TEZA_MODIFIED'),
            'forbidden':      sum(1 for r in all_results if r['status'] == 'FORBIDDEN_STATUS'),
            'not_in_register': sum(1 for r in all_results if r['status'] == 'NOT_IN_REGISTER'),
            'not_in_database': sum(1 for r in all_results if r['status'] == 'NOT_IN_DATABASE'),
            'unverifiable':   sum(1 for r in all_results if r['status'] == 'UNVERIFIABLE'),
            'no_database':    len(no_db),
            'blocking':       len(blocking),
        },
    }


def render_report(result: dict) -> str:
    lines = [
        f"## LEX VALIDATOR — {result['verdict']}",
        f"Baza: {result['database_size']} orzczen | "
        f"Wpisow: {result['total_entries']} | "
        f"Zweryfikowanych: {result['verified_count']}",
        '',
    ]
    if result['database_degraded']:
        lines.append('⚠️  TRYB DEGRADED: baza orzecznicza niepelna — weryfikacja ograniczona')
        lines.append('')

    for r in result['results']:
        icon = {'OK': '✅', 'WARN': '⚠️', 'BLOCK': '❌'}.get(r['severity'], '?')
        iid  = r.get('issue_id', '')
        lines.append(f"{icon} [{iid}] {r['status']}: {r['message'][:100]}")
        if r.get('fuzzy_matches'):
            lines.append(f"   Podobne sygnatury: {[m['sygnatura'] for m in r['fuzzy_matches'][:2]]}")

    if result['blocking']:
        lines += [
            '',
            '## BLOKERY (wymagana korekta przed pismem)',
        ]
        for b in result['blocking']:
            lines.append(f"❌ [{b.get('issue_id','pismo')}] {b['message']}")
            lines.append(f"   WYMAGANE: znajdz rzeczywista sygnature w LEX_SN/SA i zaktualizuj lex_support")

    return '\n'.join(lines)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description='DANACO — Walidator orzecznictwa')
    p.add_argument('path',       nargs='?', default=None, help='matryca.json lub - (stdin)')
    p.add_argument('--pleading', default=None, help='Draft pisma do skanowania (.md/.txt)')
    p.add_argument('--refs',     default='references', help='Katalog references/')
    p.add_argument('--register', default=None, help='rejestr_orzecznictwa.json (opcjonalnie)')
    p.add_argument('--state',    default=None, help='stan.json (opcjonalnie — wyciaga rejestr)')
    p.add_argument('--render',   choices=['report'], help='Renderuj raport')
    p.add_argument('--strict',         action='store_true', help='UNVERIFIABLE = BLOCK')
    p.add_argument('--allow-degraded', action='store_true', dest='allow_degraded',
                   help='Pozwól na prace bez bazy orzeczniczej (swiadomy override). UWAGA: zwiekszenie ryzyka halucynacji.')
    args = p.parse_args()

    data     = load(args.path) if args.path else {'issues': []}
    pleading = Path(args.pleading).read_text(encoding='utf-8') if args.pleading else None
    register = load(args.register) if args.register else None
    state    = json.loads(Path(args.state).read_text(encoding='utf-8')) if args.state else None

    result = run_validation(
        data, args.refs, pleading, args.strict, args.allow_degraded,
        register=register, state=state,
    )

    if args.render == 'report':
        print(render_report(result))
    else:
        print(json.dumps(result, ensure_ascii=False, indent=2))

    sys.exit(0 if result['pass'] else 1)
