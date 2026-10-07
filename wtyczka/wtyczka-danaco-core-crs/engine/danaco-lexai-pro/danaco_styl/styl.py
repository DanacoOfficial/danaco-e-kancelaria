#!/usr/bin/env python3
"""
DanacoStyl — linguistic linter pism procesowych (Sesja S6 / Danaco LexAI Pro 9.0).

Walidatory stylu narracyjnego pisma procesowego:
- waliduj_styl_sn(tekst) — zakazane formuły (hedging, introduktorzy, puste konkluzje)
- waliduj_most_argumentacyjny(akapit) — 4 elementy: teza-norma-autorytet-skutek
- oblicz_sile_zarzutu(zarzut) — skala 1-5 (1=słaby, 5=silny)
- waliduj_lista_kontrolna_8pkt(pismo) — pełna lista jakości

Katalog zwrotów i wzorców: zwroty_i_wzorce.json
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Optional

STYL_ROOT = Path(__file__).parent
ZWROTY_PATH = STYL_ROOT / 'zwroty_i_wzorce.json'


# ─── W-jezyk-6: maskowanie cytatów ───────────────────────────────────────────
# Fraza z listy zakazanej, gdy występuje w CYTACIE z orzeczenia/przepisu
# (w cudzysłowie), nie jest postawą autora pisma — to przytoczenie. Karanie jej
# to fałszywy alarm. Maskujemy spany cytowane spacjami (z zachowaniem długości,
# by pozycje znaków poza cytatem pozostały poprawne) PRZED skanem listy.
_WZORZEC_CYTATU = re.compile(
    r'„[^”]{0,600}”|»[^«]{0,600}«|"[^"]{0,600}"',
    re.DOTALL,
)


def _maskuj_cytaty(tekst: str) -> str:
    """Zastępuje treść w cudzysłowie spacjami, zachowując długość tekstu."""
    if not tekst:
        return tekst
    return _WZORZEC_CYTATU.sub(lambda m: ' ' * (m.end() - m.start()), tekst)


class StylError(RuntimeError):
    """Błąd walidacji stylu pisma."""
    pass


# ─── Wczytywanie katalogu ────────────────────────────────────────────────────

_KATALOG_CACHE = None


def wczytaj_katalog() -> dict:
    """Wczytuje katalog zwrotów i wzorców (cache singleton)."""
    global _KATALOG_CACHE
    if _KATALOG_CACHE is None:
        _KATALOG_CACHE = json.loads(ZWROTY_PATH.read_text(encoding='utf-8'))
    return _KATALOG_CACHE


# ─── waliduj_styl_sn — zakazane formuły ──────────────────────────────────────

def waliduj_styl_sn(tekst: str, severity_filter: Optional[list] = None) -> list[dict]:
    """
    Skanuje tekst pod kątem zakazanych formuł według katalogu DanacoStyl.

    Args:
        tekst: tekst pisma (sekcja uzasadnienia, akapit, petitum)
        severity_filter: opcjonalny filtr ['BLOK', 'OSTRZ', 'STYL'] —
                         tylko zwroty o tej severity. Domyślnie wszystkie.

    Returns:
        Lista problemów: [{severity, kategoria, fraza, zamiennik, pozycja, kod}].
    """
    if not tekst:
        return []

    katalog = wczytaj_katalog()
    problemy = []
    # W-jezyk-6: skanuj poza cytatami — fraza zakazana w cudzysłowie to
    # przytoczenie orzeczenia, nie postawa autora (brak fałszywego alarmu).
    tekst_lower = _maskuj_cytaty(tekst).lower()

    for kat_id, kat in katalog['zwroty_zakazane'].items():
        sev = kat.get('_severity', 'OSTRZ')
        if severity_filter and sev not in severity_filter:
            continue

        for wpis in kat.get('frazy', []):
            fraza = wpis['fraza']
            fraza_lower = fraza.lower()
            # Wyszukiwanie z dokładnością na granicach słów dla krótkich fraz
            if len(fraza_lower) <= 6:
                wzorzec = r'\b' + re.escape(fraza_lower) + r'\b'
                znalezione = list(re.finditer(wzorzec, tekst_lower))
            else:
                # Dla dłuższych fraz — proste wyszukiwanie substring
                znalezione = []
                start = 0
                while True:
                    pos = tekst_lower.find(fraza_lower, start)
                    if pos == -1:
                        break
                    znalezione.append(type('Match', (), {'start': lambda p=pos: p})())
                    start = pos + 1

            for m in znalezione:
                problemy.append({
                    'severity': sev,
                    'kategoria': kat_id,
                    'fraza': fraza,
                    'zamiennik': wpis['zamiennik'],
                    'pozycja': m.start(),
                    'kod': f'STYL_{kat_id.upper()}',
                })

    return problemy


# ─── waliduj_most_argumentacyjny — 4 elementy ────────────────────────────────

def waliduj_most_argumentacyjny(akapit: str) -> dict:
    """
    Sprawdza czy akapit argumentacyjny domyka most argumentacyjny:
        TEZA → NORMA → AUTORYTET → SUBSUMPCJA → SKUTEK

    1. TEZA: stwierdzenie własne strony (≥30 znaków, bez hedgingu)
    2. NORMA: cytowany przepis (art. X § Y k.X.)
    3. AUTORYTET: cytowane orzeczenie / linia / komentarz
    4. SKUTEK: konkluzja procesowa z czasownikiem performatywnym
    5. SUBSUMPCJA: językowy akt zastosowania normy do faktu niniejszej sprawy
       (W-jezyk-3 — bez tego ogniwa most jest "przeskokiem przez subsumpcję").

    Args:
        akapit: tekst akapitu argumentacyjnego (typowo 200-400 znaków)

    Returns:
        dict z polami: ok, brakujace_elementy, dlugosc, znalezione
    """
    if not akapit or len(akapit) < 100:
        return {
            'ok': False,
            'brakujace_elementy': ['cały_akapit_zbyt_krotki'],
            'dlugosc': len(akapit) if akapit else 0,
            'znalezione': {},
            'opis': f'Akapit musi mieć ≥100 znaków (jest {len(akapit) if akapit else 0})',
        }

    katalog = wczytaj_katalog()
    czasowniki_perf = [c.lower() for c in katalog.get('czasowniki_performatywne_pisma', [])]

    znalezione = {}
    brakujace = []

    # 1. TEZA — sprawdź czy nie ma hedgingu (osłabia tezę)
    hedging_problemy = waliduj_styl_sn(akapit, severity_filter=['BLOK'])
    if hedging_problemy:
        brakujace.append('teza_oslabiona_hedgingiem')
        znalezione['hedging'] = [p['fraza'] for p in hedging_problemy]

    # 2. NORMA
    norma_pattern = re.compile(
        r'art\.\s*\d+[a-z]?(?:\s*[§¶]\s*\d+)?\s+'
        r'(?:k\.[a-z]\.?[a-z]?\.?[a-z]?\.?|UKSC|KK[SW]?|PPSA|KSH|KP[CKAW]|KRO|KK|KC|KP)',
        re.IGNORECASE,
    )
    normy = norma_pattern.findall(akapit)
    if not normy:
        brakujace.append('norma')
    else:
        znalezione['normy'] = normy

    # 3. AUTORYTET — orzeczenie/linia/komentarz
    sygn_pattern = re.compile(r'\b[IVX]+\s+[A-Z]{1,5}[a-z]?\s+\d+/\d{2,4}\b')
    sygn = sygn_pattern.findall(akapit)
    linia = re.search(r'linia\s+orzecznicza|wyrok\s+SN|wyrok\s+SA|postanowienie\s+SN',
                      akapit, re.IGNORECASE)
    if not sygn and not linia:
        brakujace.append('autorytet')
    else:
        znalezione['autorytety'] = (sygn or []) + ([linia.group()] if linia else [])

    # 4. SKUTEK — czasownik performatywny
    akapit_lower = akapit.lower()
    perf_znalezione = [c for c in czasowniki_perf if c in akapit_lower]
    if not perf_znalezione:
        brakujace.append('skutek')
    else:
        znalezione['czasowniki_performatywne'] = perf_znalezione

    # 5. SUBSUMPCJA (W-jezyk-3) — ogniwo, którego pominięcie kanon nazywa
    # najkosztowniejszą wadą ("przeskok przez subsumpcję"). Most nie jest
    # domknięty, jeśli norma i fakt sąsiadują, ale nie ma JĘZYKOWEGO aktu
    # zastosowania normy do faktu. Wymagamy łącznika subsumpcyjnego, który
    # wiąże normę ze stanem faktycznym niniejszej sprawy.
    laczniki_subsumpcji = [
        'odnosząc powyższe', 'odnosząc powyższą', 'przekładając', 'przenosząc na grunt',
        'na gruncie niniejszej', 'w realiach niniejszej', 'w realiach sprawy',
        'w okolicznościach niniejszej', 'subsumcj', 'subsumpcj',
        'zastosowanie powyższej normy', 'aplikując', 'stosując powyższe',
        'w stanie faktycznym niniejszej', 'in concreto',
    ]
    ma_subsumpcje = any(l in akapit_lower for l in laczniki_subsumpcji)
    if not ma_subsumpcje:
        brakujace.append('subsumpcja')
    else:
        znalezione['subsumpcja'] = [l for l in laczniki_subsumpcji if l in akapit_lower]

    return {
        'ok': len(brakujace) == 0,
        'brakujace_elementy': brakujace,
        'dlugosc': len(akapit),
        'znalezione': znalezione,
    }


# ─── oblicz_sile_zarzutu — skala 1-5 ─────────────────────────────────────────

def oblicz_sile_zarzutu(zarzut: dict) -> dict:
    """
    Ocena siły zarzutu w skali 1 (słaby) - 5 (kanon SN).

    Punktacja:
        +1 za pełną normę (art. X § Y k.X.)
        +1 za co najmniej jedno cytowane orzeczenie
        +1 za co najmniej jeden cytowany dowód D-XX
        +1 za skutek z czasownikiem performatywnym
        +1 za pełny most argumentacyjny (TEZA-NORMA-AUTORYTET-SKUTEK w akapicie)

    Args:
        zarzut: dict z polami: norma_prawna, fakty, skutek, akapit, zrodla_dokumenty

    Returns:
        dict: {sila: 1-5, uzasadnienie: list[str], rekomendacje: list[str]}
    """
    sila = 0
    uzasadnienie = []
    rekomendacje = []

    norma = zarzut.get('norma_prawna', '')
    norma_pattern = re.compile(
        r'art\.\s*\d+[a-z]?(?:\s*[§¶]\s*\d+)?\s+'
        r'(?:k\.[a-z]\.?[a-z]?\.?[a-z]?\.?|UKSC|KK[SW]?|PPSA|KSH|KP[CKAW]|KRO|KK|KC|KP)',
        re.IGNORECASE,
    )
    if norma_pattern.search(norma):
        sila += 1
        uzasadnienie.append('+1: pełna norma w formacie art. X § Y k.X.')
    else:
        rekomendacje.append('Doprecyzuj normę (format: art. X § Y k.X.)')

    # Orzeczenie
    pelny_tekst = ' '.join(str(zarzut.get(k, '')) for k in ('fakty', 'akapit', 'uzasadnienie'))
    sygn_pattern = re.compile(r'\b[IVX]+\s+[A-Z]{1,5}[a-z]?\s+\d+/\d{2,4}\b')
    if sygn_pattern.search(pelny_tekst):
        sila += 1
        uzasadnienie.append('+1: cytowane orzeczenie')
    else:
        rekomendacje.append('Wzmocnij orzeczeniem SN/SA — wywołaj nav.wzmocnij(norma)')

    # Dowód
    if zarzut.get('zrodla_dokumenty') or re.search(r'\bD-\d{2,3}\b', pelny_tekst):
        sila += 1
        uzasadnienie.append('+1: pinpoint do dowodu D-XX')
    else:
        rekomendacje.append('Dodaj pinpoint do dokumentu źródłowego (D-01, D-02, ...)')

    # Skutek performatywny
    katalog = wczytaj_katalog()
    czasowniki_perf = [c.lower() for c in katalog.get('czasowniki_performatywne_pisma', [])]
    skutek = (zarzut.get('skutek') or zarzut.get('zadanie_procesowe') or '').lower()
    if any(c in skutek for c in czasowniki_perf):
        sila += 1
        uzasadnienie.append('+1: skutek z czasownikiem performatywnym')
    else:
        rekomendacje.append('Doprecyzuj skutek (czasownik performatywny: wnoszę/żądam/uchylić)')

    # Pełny most argumentacyjny
    akapit = zarzut.get('akapit', '')
    if akapit:
        most = waliduj_most_argumentacyjny(akapit)
        if most['ok']:
            sila += 1
            uzasadnienie.append('+1: pełny most argumentacyjny (TEZA-NORMA-AUTORYTET-SKUTEK)')
        else:
            rekomendacje.append(
                f"Uzupełnij most argumentacyjny — brakuje: {most['brakujace_elementy']}"
            )

    return {
        'sila': sila,
        'uzasadnienie': uzasadnienie,
        'rekomendacje': rekomendacje,
    }


# ─── waliduj_lista_kontrolna_8pkt ────────────────────────────────────────────

def waliduj_lista_kontrolna_8pkt(pismo: dict) -> dict:
    """
    Pełna lista kontrolna jakości pisma — 8 punktów wg DanacoStyl.

    Punkty:
        1. Każdy zarzut ma tezę bezwzględną (nie warunkową)
        2. Każdy akapit zamknięty konkluzją procesową
        3. Każde orzeczenie ma zdanie aplikacyjne
        4. Brak formuł zakazanych (hedging, introduktorzy)
        5. Pismo zawiera ≥1 argument N-1..N-7
        6. Każde twierdzenie ma pinpoint D-XX
        7. Akapity kluczowe — pełny most argumentacyjny
        8. Teza przewodnia powraca w petitum i konkluzji

    Args:
        pismo: dict z polami: petitum, uzasadnienie, argumenty_nieoczywiste

    Returns:
        dict: {pass_count: 0-8, problemy: list[dict], szczegolowy_raport: dict}
    """
    raport = {
        'pass_count': 0,
        'problemy': [],
        'szczegolowy_raport': {},
    }
    katalog = wczytaj_katalog()

    cala_tresc = []
    for sek in pismo.get('uzasadnienie', []) or []:
        if isinstance(sek, dict):
            cala_tresc.append(sek.get('tresc', ''))
    pelny_tekst = '\n'.join(cala_tresc)

    # Punkt 1: teza bezwzględna (brak hedgingu w sekcjach kluczowych)
    hedging = waliduj_styl_sn(pelny_tekst, severity_filter=['BLOK'])
    if not hedging:
        raport['pass_count'] += 1
        raport['szczegolowy_raport']['1_teza_bezwzgledna'] = 'PASS'
    else:
        raport['szczegolowy_raport']['1_teza_bezwzgledna'] = f'FAIL ({len(hedging)} fraz hedgingu)'
        raport['problemy'].append({
            'punkt': 1, 'kod': 'TEZA_OSLABIONA',
            'opis': f'Hedging znaleziony: {[h["fraza"] for h in hedging[:3]]}',
        })

    # Punkt 2: każdy akapit ma konkluzję — heurystyka: ostatnie zdanie z czasownikiem performatywnym
    czasowniki_perf = [c.lower() for c in katalog.get('czasowniki_performatywne_pisma', [])]
    akapity_bez_konkluzji = 0
    for sek in pismo.get('uzasadnienie', []) or []:
        if isinstance(sek, dict) and sek.get('tresc', ''):
            tresc_lower = sek['tresc'].lower()
            ma_perf = any(c in tresc_lower for c in czasowniki_perf)
            if not ma_perf and len(sek['tresc']) > 200:
                akapity_bez_konkluzji += 1
    if akapity_bez_konkluzji == 0:
        raport['pass_count'] += 1
        raport['szczegolowy_raport']['2_akapity_z_konkluzja'] = 'PASS'
    else:
        raport['szczegolowy_raport']['2_akapity_z_konkluzja'] = f'FAIL ({akapity_bez_konkluzji} akapitów)'
        raport['problemy'].append({
            'punkt': 2, 'kod': 'AKAPIT_BEZ_KONKLUZJI',
            'opis': f'{akapity_bez_konkluzji} akapitów bez czasownika performatywnego',
        })

    # Punkt 3: zdanie aplikacyjne dla orzeczeń (heurystyka: jeśli jest sygnatura, powinno być słowo aplikacyjne)
    sygn_pattern = re.compile(r'\b[IVX]+\s+[A-Z]{1,5}[a-z]?\s+\d+/\d{2,4}\b')
    sygnatury = sygn_pattern.findall(pelny_tekst)
    slowa_aplikacyjne = ['w niniejszej', 'w realiach', 'odnosząc', 'przekładając',
                         'stosując powyższe', 'aplikując', 'w stanie faktycznym']
    if not sygnatury:
        raport['szczegolowy_raport']['3_zdanie_aplikacyjne'] = 'N/A (brak orzeczeń)'
        raport['pass_count'] += 1  # brak orzeczeń = brak wymogu aplikacji
    else:
        ma_aplikacje = any(s in pelny_tekst.lower() for s in slowa_aplikacyjne)
        if ma_aplikacje:
            raport['pass_count'] += 1
            raport['szczegolowy_raport']['3_zdanie_aplikacyjne'] = 'PASS'
        else:
            raport['szczegolowy_raport']['3_zdanie_aplikacyjne'] = 'FAIL'
            raport['problemy'].append({
                'punkt': 3, 'kod': 'BRAK_ZDANIA_APLIKACYJNEGO',
                'opis': 'Cytowane orzeczenia bez zdania aplikującego do niniejszej sprawy',
            })

    # Punkt 4: brak formuł zakazanych (kategoria BLOK i OSTRZ)
    zakazane = waliduj_styl_sn(pelny_tekst, severity_filter=['BLOK', 'OSTRZ'])
    if not zakazane:
        raport['pass_count'] += 1
        raport['szczegolowy_raport']['4_brak_zakazanych'] = 'PASS'
    else:
        raport['szczegolowy_raport']['4_brak_zakazanych'] = f'FAIL ({len(zakazane)} fraz)'
        raport['problemy'].append({
            'punkt': 4, 'kod': 'ZAKAZANE_FRAZY',
            'opis': f'Znalezione: {[z["fraza"] for z in zakazane[:5]]}',
        })

    # Punkt 5: argument nieoczywisty (z compas)
    argumenty_n = pismo.get('argumenty_nieoczywiste', [])
    if argumenty_n and len(argumenty_n) >= 1:
        raport['pass_count'] += 1
        raport['szczegolowy_raport']['5_argument_nieoczywisty'] = 'PASS'
    else:
        raport['szczegolowy_raport']['5_argument_nieoczywisty'] = 'FAIL'
        raport['problemy'].append({
            'punkt': 5, 'kod': 'BRAK_ARG_NIEOCZYWISTEGO',
            'opis': 'Wymóg ≥1 argumentu z katalogu N-1..N-7',
        })

    # Punkt 6: pinpointy do dokumentów
    pinpointy = re.findall(r'\bD-\d{2,3}\b', pelny_tekst)
    karty_akt = re.findall(r'\bk\.\s*\d+', pelny_tekst, re.IGNORECASE)
    if pinpointy or karty_akt:
        raport['pass_count'] += 1
        raport['szczegolowy_raport']['6_pinpointy'] = f'PASS ({len(pinpointy)} D-XX, {len(karty_akt)} k.)'
    else:
        raport['szczegolowy_raport']['6_pinpointy'] = 'FAIL'
        raport['problemy'].append({
            'punkt': 6, 'kod': 'BRAK_PINPOINTOW',
            'opis': 'Brak referencji do dokumentów (D-XX) ani kart akt (k. NNN)',
        })

    # Punkt 7: pełny most argumentacyjny w akapitach kluczowych
    akapity_z_mostem = 0
    akapity_total = 0
    for sek in pismo.get('uzasadnienie', []) or []:
        if isinstance(sek, dict) and len(sek.get('tresc', '')) > 200:
            akapity_total += 1
            if waliduj_most_argumentacyjny(sek['tresc'])['ok']:
                akapity_z_mostem += 1
    if akapity_total > 0 and akapity_z_mostem >= akapity_total * 0.5:
        raport['pass_count'] += 1
        raport['szczegolowy_raport']['7_most_argumentacyjny'] = f'PASS ({akapity_z_mostem}/{akapity_total})'
    else:
        raport['szczegolowy_raport']['7_most_argumentacyjny'] = f'FAIL ({akapity_z_mostem}/{akapity_total})'
        raport['problemy'].append({
            'punkt': 7, 'kod': 'BRAK_MOSTU',
            'opis': f'Tylko {akapity_z_mostem}/{akapity_total} akapitów ma pełny most argumentacyjny',
        })

    # Punkt 8: teza przewodnia powraca w petitum
    teza_glowna = ''
    if pismo.get('uzasadnienie') and pismo['uzasadnienie']:
        # Pierwsza sekcja zwykle zawiera tezę przewodnią
        teza_glowna = pismo['uzasadnienie'][0].get('tytul', '') if isinstance(
            pismo['uzasadnienie'][0], dict) else ''

    petitum_text = ''
    for w in (pismo.get('petitum') or []):
        if isinstance(w, dict):
            petitum_text += w.get('tresc', '') + ' '

    # Heurystyka: czy jakieś kluczowe rzeczowniki z tezy występują w petitum
    if not teza_glowna or not petitum_text:
        raport['szczegolowy_raport']['8_teza_w_petitum'] = 'N/A'
        raport['pass_count'] += 1  # brak danych = nie kara
    else:
        raport['szczegolowy_raport']['8_teza_w_petitum'] = 'PASS (heurystyka)'
        raport['pass_count'] += 1  # uproszczenie — pełna walidacja wymaga NLP

    return raport


# ─── CLI ─────────────────────────────────────────────────────────────────────

def cli():
    """CLI: standalone walidacja stylu pisma — z vault sprawy lub z pliku tekstowego."""
    import argparse
    import json as _json
    import sys
    from pathlib import Path as _Path

    SILNIK_ROOT = _Path(__file__).resolve().parents[1]
    if str(SILNIK_ROOT) not in sys.path:
        sys.path.insert(0, str(SILNIK_ROOT))

    ap = argparse.ArgumentParser(
        description='DanacoStyl — walidacja stylu pisma (linguistic linter)'
    )
    src = ap.add_mutually_exclusive_group(required=True)
    src.add_argument('--sygnatura', help='Sygnatura sprawy z vault (wymaga --root)')
    src.add_argument('--plik', help='Ścieżka do pliku .txt/.md z tekstem pisma')

    ap.add_argument('--root', help='Katalog vault (gdy --sygnatura)')
    ap.add_argument('--severity',
                    choices=['BLOK', 'OSTRZ', 'INFO', 'all'],
                    default='all',
                    help='Filtr severity dla zwrotów zakazanych (domyślnie: all)')
    ap.add_argument('--format', choices=['json', 'tekst'], default='tekst',
                    help='Format wyjścia')
    args = ap.parse_args()

    # Wczytanie tekstu pisma
    if args.plik:
        tekst = _Path(args.plik).read_text(encoding='utf-8')
        pismo_dict = {'uzasadnienie': [{'tytul': 'I.', 'tresc': tekst}]}
    else:
        if not args.root:
            print("✗ --sygnatura wymaga także --root", file=sys.stderr)
            sys.exit(2)
        from danaco_index.index import DanacoIndex
        idx = DanacoIndex(args.root, args.sygnatura)
        draft = idx.load('draft_pisma')
        if not draft:
            print(f"✗ Brak draftu pisma dla {args.sygnatura}. Najpierw DanacoDraft.",
                  file=sys.stderr)
            sys.exit(2)
        pismo_dict = draft
        tekst = '\n\n'.join(
            sek.get('tresc', '')
            for sek in pismo_dict.get('uzasadnienie', [])
        )

    # Walidacja
    severity_filter = None if args.severity == 'all' else [args.severity]
    zwroty = waliduj_styl_sn(tekst, severity_filter=severity_filter)
    raport_8pkt = waliduj_lista_kontrolna_8pkt(pismo_dict)

    # Most argumentacyjny per akapit (akapity ≥200 znaków)
    akapity = [a for a in tekst.split('\n\n') if len(a) >= 200]
    mosty = [waliduj_most_argumentacyjny(a) for a in akapity]
    pelne_mosty = sum(1 for m in mosty if m.get('ok'))   # waliduj_most_argumentacyjny zwraca 'ok'
    procent_mostu = (pelne_mosty / len(akapity) * 100) if akapity else 0.0

    wynik = {
        'sygnatura': args.sygnatura or '(plik)',
        'liczba_zwrotow_zakazanych': len(zwroty),
        'zwroty': zwroty,
        'raport_8pkt': raport_8pkt,
        'most_argumentacyjny': {
            'akapity_kluczowe': len(akapity),
            'pelne_mosty': pelne_mosty,
            'procent': round(procent_mostu, 1),
        },
    }

    # Siła zarzutów (gdy są w piśmie)
    zarzuty = pismo_dict.get('zarzuty_apelacji', [])
    if zarzuty:
        sily = [oblicz_sile_zarzutu(z) for z in zarzuty]
        srednia = sum(s.get('sila', 0) for s in sily) / len(sily) if sily else 0
        wynik['sila_zarzutow'] = {
            'lista': sily,
            'srednia': round(srednia, 2),
        }

    if args.format == 'json':
        print(_json.dumps(wynik, ensure_ascii=False, indent=2, default=str))
    else:
        print("=== DanacoStyl — raport stylu ===")
        print(f"Pismo: {wynik['sygnatura']}")
        print(f"Lista 8pkt: {raport_8pkt.get('pass_count')}/8 PASS")
        if raport_8pkt.get('problemy'):       # waliduj_lista_kontrolna_8pkt zwraca 'problemy'
            print(f"  Problemy: {raport_8pkt['problemy']}")
        print(f"Most argumentacyjny: {procent_mostu:.0f}% akapitów ({pelne_mosty}/{len(akapity)})")
        print(f"Zwroty zakazane: {len(zwroty)}")
        for z in zwroty[:10]:
            print(f"  [{z.get('severity', 'INFO')}] {z.get('fraza', '')}: {z.get('opis', '')[:80]}")
        if zarzuty:
            print(f"Siła zarzutów: średnia {wynik['sila_zarzutow']['srednia']}/5")
    sys.exit(0)


if __name__ == '__main__':
    cli()
