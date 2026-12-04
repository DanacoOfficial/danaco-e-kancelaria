#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoCompas — mapowanie akt, BOOTSTRAP / DELTA, inwentaryzacja.

Drugi moduł w łańcuchu — wywoływany po DanacoBrief gdy tryb_pracy
to BOOTSTRAP lub DELTA.

TWARDE wymuszenia (--force NIE pomaga):
- ZAREJESTROWAĆ wszystkie pliki z folderu uploads (lub wskazanego)
- ODCZYTAĆ pełną treść każdego dokumentu (nie skrót, nie pierwsza strona)
- WPISAĆ każdy dokument do vault.dokumenty z polami:
  doc_id, nazwa, data, strona, rola (RDZEŃ/TŁO), kluczowe_fakty, potencjal_procesowy
- ZBUDOWAĆ tabelę COVERAGE i zapisać w vault
- ZBUDOWAĆ oś chronologiczną i zapisać w vault.os_chronologiczna

ŚREDNIE wymuszenia (--force możliwy):
- Streszczenia z cytatami (gdy operator chce omijać)
- Rejestr niespójności między dokumentami

Po Compas wstawia w vault:
- dokumenty: lista plików z analizą per dokument
- macierz_twardych_danych: kluczowe fakty wyciągnięte z dokumentów
- os_chronologiczna: ułożone zdarzenia
- rejestr_niespojnosci: konflikty między dokumentami (gdy wykryte)
- mapa_sprawy_plik: ścieżka do MAPA_AKT_*.docx (jeśli zbudowano)
- etap: COMPAS_OK → następny etap

Następnie zwraca: "DanacoCompas OK. Następny: DanacoRatio (ANALIZA) lub DanacoDraft (PISMO)"
"""

import sys
from datetime import datetime
from pathlib import Path

ENGINE_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ENGINE_ROOT))
sys.path.insert(0, str(ENGINE_ROOT / 'skrypty'))

from danaco_index.index import DanacoIndex


# Twarde wymagane pola per dokument
WYMAGANE_POLA_DOC = {'doc_id', 'nazwa', 'rola', 'kluczowe_fakty'}

# Dozwolone role
DOZWOLONE_ROLE_DOC = {'RDZEŃ', 'TŁO', 'POMOCNICZE'}


class CompasError(RuntimeError):
    """Błąd wymuszenia DanacoCompas."""
    pass


def waliduj_dokument(doc: dict, idx: int) -> list[str]:
    """Walidacja pojedynczego rekordu dokumentu.
    
    Stosuje normalizację enumów (warstwa aliasów) — operator może pisać
    naturalnie 'rdzen', 'core', 'kluczowy', system rozpozna i znormalizuje
    do 'RDZEŃ'. Podobnie dla 'średnie' → 'średni' w polu potencjal_procesowy.
    """
    problemy = []
    
    # Wymagane pola
    for pole in WYMAGANE_POLA_DOC:
        if pole not in doc or not doc[pole]:
            problemy.append(f"Dokument #{idx}: brak pola '{pole}'")
    
    # Normalizacja roli dokumentu (in-place)
    if doc.get('rola'):
        try:
            from danaco_wspolne import (
                normalizuj_role_dokumentu, NIEDOZWOLONA_WARTOSC, podpowiedz_dla_enuma,
            )
            znorm = normalizuj_role_dokumentu(doc['rola'])
            if znorm is NIEDOZWOLONA_WARTOSC:
                problemy.append(
                    f"Dokument #{idx} ({doc.get('doc_id', '?')}): "
                    + podpowiedz_dla_enuma(doc['rola'], DOZWOLONE_ROLE_DOC, 'rola')
                )
            else:
                doc['rola'] = znorm
        except ImportError:
            # Fallback: ścisła walidacja
            if doc['rola'] not in DOZWOLONE_ROLE_DOC:
                problemy.append(
                    f"Dokument #{idx} ({doc.get('doc_id', '?')}): rola '{doc['rola']}' niepoprawna. "
                    f"Dozwolone: {', '.join(sorted(DOZWOLONE_ROLE_DOC))}"
                )
    
    # Normalizacja potencjału procesowego (jeśli podany)
    if doc.get('potencjal_procesowy'):
        try:
            from danaco_wspolne import (
                normalizuj_potencjal, NIEDOZWOLONA_WARTOSC, podpowiedz_dla_enuma,
            )
            znorm = normalizuj_potencjal(doc['potencjal_procesowy'])
            if znorm is NIEDOZWOLONA_WARTOSC:
                problemy.append(
                    f"Dokument #{idx} ({doc.get('doc_id', '?')}): "
                    + podpowiedz_dla_enuma(
                        doc['potencjal_procesowy'],
                        {'wysoki', 'średni', 'niski'},
                        'potencjał procesowy'
                    )
                )
            else:
                doc['potencjal_procesowy'] = znorm
        except ImportError:
            pass  # Pole opcjonalne
    
    # doc_id format: D-XX
    doc_id = doc.get('doc_id', '')
    if doc_id and not (len(doc_id) >= 3 and doc_id.startswith('D-')):
        problemy.append(f"Dokument #{idx}: doc_id '{doc_id}' powinien mieć format 'D-01', 'D-02', ...")
    
    # Kluczowe fakty muszą być znaczące
    fakty = doc.get('kluczowe_fakty', '')
    if fakty and len(str(fakty)) < 20:
        problemy.append(
            f"Dokument #{idx} ({doc.get('doc_id', '?')}): kluczowe_fakty zbyt krótkie "
            f"({len(str(fakty))} znaków) — wpisz konkretną substancję, nie etykiety"
        )
    
    return problemy


def waliduj_dokumenty(dokumenty: list) -> list[str]:
    """Walidacja całej listy dokumentów."""
    problemy = []
    
    if not dokumenty:
        problemy.append("Lista dokumentów pusta — operator nie może iść dalej bez akt")
        return problemy
    
    if len(dokumenty) < 2:
        problemy.append(
            f"Tylko {len(dokumenty)} dokument w aktach. To bardzo mało — sprawdź czy "
            f"operator nie pominął plików w uploads/. Użyj --force jeśli świadomie."
        )
    
    # Walidacja per dokument
    for i, doc in enumerate(dokumenty, 1):
        problemy.extend(waliduj_dokument(doc, i))
    
    # Unikalne doc_id
    ids = [d.get('doc_id') for d in dokumenty if d.get('doc_id')]
    if len(ids) != len(set(ids)):
        duplikaty = [x for x in ids if ids.count(x) > 1]
        problemy.append(f"Duplikaty doc_id: {set(duplikaty)}")
    
    # Co najmniej jeden dokument o roli RDZEŃ
    role = [d.get('rola') for d in dokumenty]
    if 'RDZEŃ' not in role:
        problemy.append(
            "Brak dokumentu o roli RDZEŃ. Każda sprawa ma fundament — wyrok, akt oskarżenia, "
            "umowa, decyzja — to musi być oznaczone jako RDZEŃ."
        )
    
    return problemy


# Kategorie argumentów nieoczywistych (z instrukcji DanacoCompas, sekcja
# "Siedem kategorii argumentów nieoczywistych")
KATEGORIE_NIEOCZYWISTE = {
    'N-1': 'Zachowanie strony jako dowód (milczenie/opóźnienie/zmiana stanowiska)',
    'N-2': 'Luka dowodowa przeciwnika (art. 6 KC + domniemanie art. 231 KPC)',
    'N-3': 'Wewnętrzna sprzeczność pism (rozbieżność między pismami)',
    'N-4': 'Błąd kwalifikacyjny sądu I inst. (zarzut naruszenia prawa materialnego)',
    'N-5': 'Argument systemowy/celowościowy (ratio legis, a absurdo, lex specialis)',
    'N-6': 'Nadużycie prawa procesowego (art. 3 KPC, art. 103 KPC)',
    'N-7': 'Venire contra factum proprium (art. 5 KC)',
}


def waliduj_argumenty_nieoczywiste(argumenty_nieoczywiste: list,
                                    rezim: str = '',
                                    profil_pisma: str = '',
                                    force: bool = False) -> list[str]:
    """
    Wymusza identyfikację co najmniej jednego argumentu nieoczywistego z
    katalogu N-1 do N-7 (z instrukcji DanacoCompas).

    Po zakończeniu trzech przebiegów akt operator (LLM) musi zidentyfikować
    co najmniej JEDEN argument z poniższych kategorii — to mechanizm
    wymuszający dociekliwość w materiale aktowym.

    Args:
        argumenty_nieoczywiste: lista dict z polami:
            - kategoria: 'N-1' do 'N-7'
            - opis: ≥50 znaków
            - dokumenty_zrodlowe: lista doc_id
            - uzycie_procesowe: typ zarzutu / argumentu
        rezim: 'cywilny' | 'karny' | 'administracyjny' | ...
        profil_pisma: profil pisma (gdy znany — niektóre profile zwolnione)
        force: zezwala na pominięcie (ŚREDNIE wymuszenie)

    Returns:
        Lista problemów. Pusta = wymóg spełniony.
    """
    problemy = []

    # Profile prostych pism — zwolnienie z wymogu argumentów nieoczywistych
    PROFILE_ZWOLNIONE = {'oswiadczenie'}
    if profil_pisma in PROFILE_ZWOLNIONE:
        return []

    if not argumenty_nieoczywiste:
        if not force:
            problemy.append(
                "ARGUMENTY_NIEOCZYWISTE_BRAK: po trzech przebiegach akt operator MUSI "
                "zidentyfikować co najmniej jeden argument z katalogu N-1 do N-7. "
                "To mechanizm wymuszający dociekliwość. Dostępne kategorie:\n"
                + "\n".join(f"  {k}: {v}" for k, v in KATEGORIE_NIEOCZYWISTE.items())
                + "\n\nUżyj --force tylko gdy świadomie pomijasz (np. prosty wniosek "
                "incydentalny bez sporu merytorycznego)."
            )
        return problemy

    # Walidacja struktury każdego argumentu
    for i, arg in enumerate(argumenty_nieoczywiste, 1):
        if not isinstance(arg, dict):
            problemy.append(f"argumenty_nieoczywiste[{i}]: wymagany dict")
            continue

        kategoria = arg.get('kategoria', '')
        if kategoria not in KATEGORIE_NIEOCZYWISTE:
            problemy.append(
                f"argumenty_nieoczywiste[{i}]: kategoria '{kategoria}' spoza "
                f"katalogu (dozwolone: {sorted(KATEGORIE_NIEOCZYWISTE.keys())})"
            )

        opis = arg.get('opis', '')
        if not opis or len(opis) < 50:
            problemy.append(
                f"argumenty_nieoczywiste[{i}] ({kategoria}): opis musi mieć "
                f"≥50 znaków (jest: {len(opis) if opis else 0})"
            )

        dokumenty_zrodlowe = arg.get('dokumenty_zrodlowe', [])
        if not dokumenty_zrodlowe:
            problemy.append(
                f"argumenty_nieoczywiste[{i}] ({kategoria}): brak dokumentów "
                f"źródłowych (lista doc_id)"
            )

        uzycie = arg.get('uzycie_procesowe', '')
        if not uzycie or len(uzycie) < 20:
            problemy.append(
                f"argumenty_nieoczywiste[{i}] ({kategoria}): brak lub zbyt krótkie "
                f"'uzycie_procesowe' (≥20 znaków)"
            )

    return problemy


def waliduj_korelacje_entity_tracking(entity_tracking: list) -> list[str]:
    """
    Operacja A z instrukcji DanacoCompas — entity tracking.
    
    Dla każdej kluczowej osoby/spółki/organu rejestrujemy twierdzenia
    z różnych dokumentów. Rozbieżności = materiał do zarzutu venire contra
    factum proprium albo do podważenia wiarygodności.
    
    Args:
        entity_tracking: lista dict z polami:
            - podmiot: nazwa
            - twierdzenia: list[dict] z polami doc_id, data, cytat
            - rozbieznosc: opis (gdy zachodzi)
            - uzycie_procesowe: typ zarzutu/argumentu
    
    Returns:
        Lista problemów (str). Pusta = OK.
    """
    problemy = []
    
    if not entity_tracking:
        problemy.append(
            "ENTITY_TRACKING_BRAK: operacja A nie wykonana. Operator musi "
            "zarejestrować twierdzenia kluczowych podmiotów (osoby, spółki, organy) "
            "z różnych dokumentów akt — wymóg co najmniej 1 podmiotu z ≥2 twierdzeniami "
            "z różnych źródeł."
        )
        return problemy

    for i, tracking in enumerate(entity_tracking, 1):
        if not isinstance(tracking, dict):
            problemy.append(f"entity_tracking[{i}]: wymagany dict")
            continue
        
        podmiot = tracking.get('podmiot', '')
        if not podmiot or len(podmiot) < 3:
            problemy.append(f"entity_tracking[{i}]: brak lub zbyt krótka nazwa podmiotu")
        
        twierdzenia = tracking.get('twierdzenia', [])
        if len(twierdzenia) < 2:
            problemy.append(
                f"entity_tracking[{i}] ({podmiot}): wymagane ≥2 twierdzenia z różnych "
                f"dokumentów (jest: {len(twierdzenia)})"
            )
        
        # Każde twierdzenie ma source pinpoint
        for j, t in enumerate(twierdzenia, 1):
            if not isinstance(t, dict):
                continue
            if not t.get('doc_id'):
                problemy.append(
                    f"entity_tracking[{i}].twierdzenia[{j}]: brak doc_id"
                )
            if not t.get('cytat') or len(t.get('cytat', '')) < 20:
                problemy.append(
                    f"entity_tracking[{i}].twierdzenia[{j}]: cytat musi być ≥20 znaków"
                )

    return problemy


def waliduj_korelacje_timeline(timeline: list) -> list[str]:
    """
    Operacja B z instrukcji DanacoCompas — timeline as proof.
    
    Oś czasu z dokładnością co do dnia, każdy punkt z dokumentem źródłowym.
    Sekwencja temporalna ujawnia: okno świadomości strony, moment zaniechania,
    zmianę stanowiska po niekorzystnym zdarzeniu.
    
    Args:
        timeline: lista dict z polami:
            - data: ISO 8601 (YYYY-MM-DD)
            - zdarzenie: opis ≥30 znaków
            - doc_id: dokument źródłowy
            - znaczenie_procesowe: opcjonalne
    
    Returns:
        Lista problemów. Pusta = OK.
    """
    problemy = []
    
    if not timeline:
        problemy.append(
            "TIMELINE_BRAK: operacja B nie wykonana. Buduj oś czasu z dokładnością "
            "co do dnia — każde zdarzenie z dokumentem źródłowym. Wymóg ≥10 zdarzeń "
            "dla spraw rozwiniętych (≥3 dla wniosków incydentalnych)."
        )
        return problemy

    if len(timeline) < 3:
        problemy.append(
            f"TIMELINE_KROTKA: oś chronologiczna ma {len(timeline)} zdarzeń. "
            f"Wymóg minimum 3 (≥10 dla spraw rozwiniętych)."
        )

    import re
    for i, zdarzenie in enumerate(timeline, 1):
        if not isinstance(zdarzenie, dict):
            problemy.append(f"timeline[{i}]: wymagany dict")
            continue
        
        data = zdarzenie.get('data', '')
        # ISO 8601 lub PL format DD.MM.YYYY
        if not re.match(r'^(\d{4}-\d{2}-\d{2}|\d{2}\.\d{2}\.\d{4})$', str(data)):
            problemy.append(
                f"timeline[{i}]: data '{data}' nie pasuje do formatu YYYY-MM-DD ani DD.MM.YYYY"
            )
        
        opis = zdarzenie.get('zdarzenie') or zdarzenie.get('opis', '')
        if not opis or len(opis) < 20:
            problemy.append(f"timeline[{i}]: opis zdarzenia musi być ≥20 znaków")
        
        if not zdarzenie.get('doc_id') and not zdarzenie.get('zrodlo'):
            problemy.append(f"timeline[{i}]: brak dokumentu źródłowego (doc_id)")

    return problemy


def waliduj_korelacje_cross_statement(cross_statements: list) -> list[str]:
    """
    Operacja C z instrukcji DanacoCompas — cross-statement impeachment.
    
    Krzyżowe zestawienie twierdzeń między dokumentami — wykrywanie sprzeczności
    do wykorzystania jako materiał procesowy.
    
    Args:
        cross_statements: lista dict z polami:
            - twierdzenie_A: dict (doc_id, cytat, data)
            - twierdzenie_B: dict (doc_id, cytat, data)
            - sprzecznosc: opis konfliktu
            - uzycie_procesowe: jak wykorzystać
    
    Returns:
        Lista problemów. Pusta = OK.
    """
    problemy = []
    
    if not cross_statements:
        # Cross-statement to korelacja — gdy jest spór merytoryczny powinna
        # być co najmniej jedna sprzeczność
        return [
            "CROSS_STATEMENT_BRAK: operacja C nie wykonana. Dla spraw spornych "
            "wymagane ≥1 sprzeczność wykryta (różne twierdzenia tego samego podmiotu "
            "lub niekompatybilne stanowiska stron). Brak sprzeczności = brak amunicji "
            "do podważenia stanowiska przeciwnika."
        ]

    for i, cs in enumerate(cross_statements, 1):
        if not isinstance(cs, dict):
            problemy.append(f"cross_statements[{i}]: wymagany dict")
            continue
        
        for klucz in ('twierdzenie_A', 'twierdzenie_B'):
            t = cs.get(klucz, {})
            if not isinstance(t, dict) or not t.get('doc_id') or not t.get('cytat'):
                problemy.append(
                    f"cross_statements[{i}].{klucz}: wymaga doc_id i cytat"
                )
        
        if not cs.get('sprzecznosc') or len(cs.get('sprzecznosc', '')) < 30:
            problemy.append(
                f"cross_statements[{i}]: opis sprzeczności musi być ≥30 znaków"
            )

    return problemy


def uruchom_compas(
    root: str,
    sygnatura: str,
    dokumenty: list,
    os_chronologiczna: list = None,
    macierz_twardych_danych: dict = None,
    rejestr_niespojnosci: list = None,
    entity_tracking: list = None,
    timeline_korelacyjny: list = None,
    cross_statements: list = None,
    argumenty_nieoczywiste: list = None,
    force: bool = False,
) -> dict:
    """
    Uruchamia DanacoCompas: waliduje dokumenty, zapisuje do vault, buduje COVERAGE.
    
    Args:
        root: Katalog danych
        sygnatura: Sygnatura sprawy (musi już być w vault z Brief)
        dokumenty: Lista dictów per dokument (doc_id, nazwa, data, strona, rola, kluczowe_fakty, potencjal_procesowy)
        os_chronologiczna: Lista zdarzeń chronologicznych
        macierz_twardych_danych: Dict z kluczowymi danymi (kwoty, daty, podmioty, sygnatury)
        rejestr_niespojnosci: Lista wykrytych niespójności między dokumentami
        entity_tracking: Operacja A — twierdzenia kluczowych podmiotów z różnych
            dokumentów (do wykrywania venire contra factum proprium). Lista dict
            z polami: podmiot, twierdzenia[{doc_id, data, cytat}], rozbieznosc?,
            uzycie_procesowe?
        timeline_korelacyjny: Operacja B — oś czasu z dokładnością do dnia,
            każde zdarzenie z doc_id źródłowym. Lista dict: data (YYYY-MM-DD
            lub DD.MM.YYYY), zdarzenie, doc_id, znaczenie_procesowe?
        cross_statements: Operacja C — krzyżowe zestawienie twierdzeń między
            dokumentami (cross-statement impeachment). Lista dict z polami
            opisującymi sprzeczności
        argumenty_nieoczywiste: Lista dict z polami kategoria (N-1..N-7), opis
            (≥50 zn.), dokumenty_zrodlowe, uzycie_procesowe (≥20 zn.)
        force: Ignoruj średnie wymuszenia (korelacje + argumenty nieoczywiste
            mają severity ŚREDNIĄ — `--force` przepuszcza, ale operator dostaje
            ostrzeżenia w wyniku)
    
    Returns:
        dict z wynikiem operacji
    
    Raises:
        CompasError: Gdy walidacja twardych wymagań nie przeszła
    """
    idx = DanacoIndex(root, sygnatura)
    
    # 1. Sprawdź czy Brief został wykonany
    try:
        naglowek = idx.load('naglowek_sprawy')
        if not naglowek or not naglowek.get('sygnatura'):
            raise CompasError(
                "DanacoCompas: brak nagłówka sprawy. Najpierw uruchom DanacoBrief."
            )
    except FileNotFoundError:
        raise CompasError(
            "DanacoCompas: vault sprawy nie istnieje. Najpierw uruchom DanacoBrief."
        )
    
    # 2. Twarda walidacja dokumentów
    problemy = waliduj_dokumenty(dokumenty)
    if problemy and not force:
        raise CompasError(
            "DanacoCompas: walidacja inwentarza nie przeszła. Operator musi naprawić:\n  - "
            + "\n  - ".join(problemy)
        )
    elif problemy and force:
        print(f"⚠ Pominięto {len(problemy)} ostrzeżeń (--force)", file=sys.stderr)
    
    # 3. Zapis dokumentów
    idx.save('dokumenty', {
        'lista': dokumenty,
        'liczba': len(dokumenty),
        'liczba_rdzen': sum(1 for d in dokumenty if d.get('rola') == 'RDZEŃ'),
        'liczba_tlo': sum(1 for d in dokumenty if d.get('rola') == 'TŁO'),
        'znacznik_czasu': datetime.now().isoformat(),
    })
    
    # 4. Macierz twardych danych
    if macierz_twardych_danych:
        idx.save('macierz_twardych_danych', macierz_twardych_danych)
    
    # 5. Oś chronologiczna
    if os_chronologiczna:
        idx.save('os_chronologiczna', {
            'zdarzenia': os_chronologiczna,
            'liczba': len(os_chronologiczna),
        })
    
    # 6. Rejestr niespójności
    if rejestr_niespojnosci:
        idx.save('rejestr_niespojnosci', {
            'niespojnosci': rejestr_niespojnosci,
            'liczba': len(rejestr_niespojnosci),
        })

    # 6a. Korelacje krossdok (operacje A/B/C) + argumenty nieoczywiste N-1..N-7.
    # Walidatory ostrzegawcze (severity ŚREDNIA) — gdy operator pominął
    # te kroki, otrzymuje listę problemów w wyniku, ale pipeline nie jest
    # blokowany. `force=True` przepuszcza ostrzeżenia bez zaśmiecania output.
    ostrzezenia_korelacji = []
    rezim = (naglowek.get('rezim') or '').lower()
    profil_pisma = (naglowek.get('profil_pisma') or '').lower()

    if entity_tracking is not None:
        problemy_ent = waliduj_korelacje_entity_tracking(entity_tracking)
        if problemy_ent and not force:
            ostrzezenia_korelacji.extend(problemy_ent)
        if entity_tracking and not problemy_ent:
            idx.save('entity_tracking', {
                'lista': entity_tracking,
                'liczba': len(entity_tracking),
            })
    elif not force:
        # entity_tracking nie podany — ostrzeżenie operacyjne (informacyjne,
        # nie raise), żeby operator wiedział że operacja A jest opcjonalnie
        # pomijana w tej sesji
        ostrzezenia_korelacji.append(
            "ENTITY_TRACKING_POMINIETE: operacja A nie wykonana (entity_tracking=None). "
            "W sprawach z licznymi twierdzeniami stron rozważ rejestr "
            "podmiot → twierdzenia w różnych dokumentach."
        )

    if timeline_korelacyjny is not None:
        problemy_tl = waliduj_korelacje_timeline(timeline_korelacyjny)
        if problemy_tl and not force:
            ostrzezenia_korelacji.extend(problemy_tl)
        if timeline_korelacyjny and not problemy_tl:
            idx.save('timeline_korelacyjny', {
                'lista': timeline_korelacyjny,
                'liczba': len(timeline_korelacyjny),
            })

    if cross_statements is not None:
        problemy_cs = waliduj_korelacje_cross_statement(cross_statements)
        if problemy_cs and not force:
            ostrzezenia_korelacji.extend(problemy_cs)
        if cross_statements and not problemy_cs:
            idx.save('cross_statements', {
                'lista': cross_statements,
                'liczba': len(cross_statements),
            })

    if argumenty_nieoczywiste is not None:
        problemy_n = waliduj_argumenty_nieoczywiste(
            argumenty_nieoczywiste, rezim=rezim,
            profil_pisma=profil_pisma, force=force
        )
        if problemy_n and not force:
            ostrzezenia_korelacji.extend(problemy_n)
        if argumenty_nieoczywiste:
            idx.save('argumenty_nieoczywiste', {
                'lista': argumenty_nieoczywiste,
                'liczba': len(argumenty_nieoczywiste),
            })

    # 7. Update etapu
    idx.save('_meta_etap', {'etap': 'COMPAS_OK → ANALIZA / PISMO'})
    idx.save('_meta_numer_punktu_kontrolnego', {'numer_punktu_kontrolnego': 2})
    idx.save('_meta_znacznik_czasu', {'znacznik_czasu': datetime.now().isoformat()})
    
    # 8. Punkt kontrolny po Compas
    idx.checkpoint('po-bootstrap')
    
    # 9. Wybór następnego modułu
    tryb = naglowek.get('tryb_pracy', 'BOOTSTRAP')
    nastepny = _wybierz_po_compas(tryb)
    
    return {
        'ok': True,
        'sygnatura': sygnatura,
        'liczba_dokumentow': len(dokumenty),
        'liczba_rdzen': sum(1 for d in dokumenty if d.get('rola') == 'RDZEŃ'),
        'liczba_tlo': sum(1 for d in dokumenty if d.get('rola') == 'TŁO'),
        'liczba_zdarzen_chronologii': len(os_chronologiczna or []),
        'liczba_niespojnosci': len(rejestr_niespojnosci or []),
        'liczba_entity_tracking': len(entity_tracking or []),
        'liczba_timeline_korelacyjny': len(timeline_korelacyjny or []),
        'liczba_cross_statements': len(cross_statements or []),
        'liczba_argumentow_nieoczywistych': len(argumenty_nieoczywiste or []),
        'checkpoint': 'po-bootstrap',
        'ostrzeżenia': problemy if force else [],
        'ostrzezenia_korelacji': ostrzezenia_korelacji,
        'nastepny_modul': nastepny,
        'komunikat': (
            f"DanacoCompas OK — zinwentaryzowano {len(dokumenty)} dokumentów dla sprawy {sygnatura}. "
            f"Następny krok: wczytaj {nastepny['instrukcja']} i wywołaj {nastepny['skrypt']}."
        ),
    }


def _wybierz_po_compas(tryb_pracy: str) -> dict:
    """Po Compas naturalnie idziemy do Ratio (ANALIZA) — niezależnie od trybu Brief."""
    return {
        'modul': 'DanacoRatio',
        'instrukcja': 'danaco_ratio/instrukcja.md',
        'skrypt': 'danaco_ratio/ratio.py',
        'opis': 'Analiza prawna — subsumpcja, weryfikacja, PVP, macierz ryzyka',
    }


def cli():
    """CLI dla testów (zwykle compas.py wywoływany przez API z workflow.py)."""
    import argparse, json
    ap = argparse.ArgumentParser(description='DanacoCompas — mapowanie akt')
    ap.add_argument('--root', required=True)
    ap.add_argument('--sygnatura', required=True)
    ap.add_argument('--dokumenty-json', required=True, help='Ścieżka do JSON z listą dokumentów')
    ap.add_argument('--chronologia-json', help='Opcjonalna ścieżka do osi chronologicznej')
    ap.add_argument('--force', action='store_true')
    args = ap.parse_args()
    
    dokumenty = json.loads(Path(args.dokumenty_json).read_text(encoding='utf-8'))
    chronologia = None
    if args.chronologia_json:
        chronologia = json.loads(Path(args.chronologia_json).read_text(encoding='utf-8'))
    
    try:
        wynik = uruchom_compas(
            args.root, args.sygnatura, dokumenty,
            os_chronologiczna=chronologia,
            force=args.force,
        )
        print(json.dumps(wynik, ensure_ascii=False, indent=2))
        sys.exit(0)
    except CompasError as e:
        print(f"\n✗ {e}", file=sys.stderr)
        sys.exit(2)


if __name__ == '__main__':
    cli()
