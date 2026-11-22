#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoRatio — silnik analizy prawnej.

Trzeci moduł w łańcuchu — wywoływany po DanacoCompas. Najszerszy moduł
silnika — pokrywa 11 starych modułów v8.2.1:
  silnik-analizy-prawnej, weryfikacja-przeslanek, subsumpcja,
  wzorce-rozumowania, macierz-ryzyka, strategia-procesowa,
  wzmacnianie-argumentow, taktyka-rozprawowa, analiza-kosztowa,
  analiza-incydentalna, profil-pisma.

Sub-fazy (wywoływane sekwencyjnie):
  1. SUBSUMPCJA — fakty pod normy (per zarzut/przedmiot)
  2. WERYFIKACJA PRZESŁANEK — komplet znamion / elementów konstrukcji
  3. REJESTR ARGUMENTÓW — atuty własne i przeciwnika
  4. MACIERZ RYZYKA — kategorie ryzyka procesowego
  5. PVP A/B/C — trzy ścieżki wygrywające z oceną
  6. REKOMENDACJA STRATEGICZNA — wybór ścieżki + uzasadnienie
  7. WZMACNIANIE — orzecznictwo, doktryna, linie orzecznicze (z bazy LEX)

TWARDE wymuszenia:
- Brief i Compas muszą być wykonane (sprawdzanie naglowek + dokumenty w vault)
- Każdy zarzut/element musi być zsubsumowany (kotwica subsumpcji wypełniona)
- Rejestr argumentów min. 3 wpisy (zarówno za, jak i przeciw)
- Macierz ryzyka min. 3 kategorie zaadresowane
- PVP musi mieć 3 warianty (A/B/C), nie 1
- Rekomendacja strategiczna musi być uzasadniona ≥30 znaków
- Kontrola źródłowa: każde twierdzenie ma identyfikator dokumentu źródłowego (D-XX)

ŚREDNIE wymuszenia (--force możliwy):
- Wzmacnianie orzecznictwem (gdy operator skupia się na prostym piśmie)
- Analiza kosztowa (opcjonalna w trybie pisma)
- Taktyka rozprawowa (tylko gdy zaplanowana rozprawa)

Po Ratio zapisuje w vault:
  subsumpcje, weryfikacja_przeslanek, rejestr_argumentow, macierz_ryzyka,
  sciezki_wygrywajace, rekomendacja_strategiczna, strategia_zatwierdzona,
  material_do_pisma (gotowy do Drafta), wzmocnienia
"""

import re
import sys
from datetime import datetime
from pathlib import Path

ENGINE_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ENGINE_ROOT))
sys.path.insert(0, str(ENGINE_ROOT / 'skrypty'))

from danaco_index.index import DanacoIndex

# Lazy import nawigatora LEX (gdy używane auto-wzmocnienia)
_lex_navigator = None


def _get_lex_navigator():
    """Lazy-load nawigatora żeby uniknąć kosztu wczytywania indeksów gdy nie używany."""
    global _lex_navigator
    if _lex_navigator is None:
        try:
            from danaco_lex.navigator import LexNavigator
            _lex_navigator = LexNavigator()
        except (ImportError, FileNotFoundError) as e:
            return None
    return _lex_navigator


# Twarde enumeraty
DOZWOLONE_KATEGORIE_RYZYKA = {
    'PROCESOWE',           # przedawnienie, prekluzja, niedopuszczalność
    'DOWODOWE',            # brak/słabość dowodów
    'PRAWNE',              # interpretacyjne, kolizja norm, ETPCz
    'EGZEKUCYJNE',         # ściągalność wyroku
    'KOSZTOWE',            # opłaty, koszty zastępstwa
    'WIZERUNKOWE',         # konsekwencje publiczne
    'RELACYJNE',           # relacje z drugą stroną, mediacja
}

DOZWOLONE_PROFILE_RYZYKA = {'NISKI', 'ŚREDNI', 'WYSOKI', 'KRYTYCZNY'}

DOZWOLONE_KATEGORIE_ARGUMENTU = {
    'ATUT_WLASNY',         # argument za naszym stanowiskiem
    'ATUT_PRZECIWNIKA',    # argument przeciwko nam
    'KONTRARGUMENT',       # nasza odpowiedź na atut przeciwnika
    'NEUTRALNY',           # bez wyraźnej polaryzacji
}


class RatioError(RuntimeError):
    """Błąd wymuszenia DanacoRatio."""
    pass


def _waliduj_kontekst_wstepny(idx: DanacoIndex) -> None:
    """Sprawdza czy Brief i Compas są wykonane."""
    naglowek = idx.load('naglowek_sprawy')
    if not naglowek or not naglowek.get('sygnatura'):
        raise RatioError(
            "DanacoRatio: brak nagłówka sprawy. Najpierw uruchom DanacoBrief."
        )
    dokumenty = idx.load('dokumenty')
    if not dokumenty or not dokumenty.get('lista'):
        raise RatioError(
            "DanacoRatio: brak inwentarza dokumentów. Najpierw uruchom DanacoCompas."
        )
    return naglowek, dokumenty


def waliduj_subsumpcje(subsumpcje: list, dokumenty_lista: list) -> list[str]:
    """Walidacja subsumpcji per zarzut/przedmiot."""
    problemy = []
    if not subsumpcje:
        problemy.append(
            "Brak subsumpcji. Każdy zarzut/przedmiot sprawy musi być zsubsumowany "
            "pod konkretną normę z bazy LEX."
        )
        return problemy

    for i, sub in enumerate(subsumpcje, 1):
        # Wymagane pola subsumpcji
        for pole in ('przedmiot', 'norma_prawna', 'fakty', 'wynik'):
            if not sub.get(pole):
                problemy.append(
                    f"Subsumpcja #{i}: brak pola '{pole}'"
                )
        # norma_prawna powinna mieć art./§
        norma = sub.get('norma_prawna', '')
        if norma and not any(s in norma for s in ('art.', '§', 'art ', 'Art.')):
            problemy.append(
                f"Subsumpcja #{i}: norma_prawna '{norma}' nie wygląda na "
                f"przepis (brak 'art.' lub '§')"
            )
        # Kontrola źródłowa: identyfikatory dokumentów
        zrodla = sub.get('zrodla_dokumenty', [])
        if not zrodla:
            problemy.append(
                f"Subsumpcja #{i} ({sub.get('przedmiot', '?')}): brak identyfikatorów "
                f"dokumentów źródłowych (np. ['D-01', 'D-03'])"
            )
        else:
            znane_id = {d.get('doc_id') for d in dokumenty_lista}
            nieznane = set(zrodla) - znane_id
            if nieznane:
                problemy.append(
                    f"Subsumpcja #{i}: nieznane identyfikatory dokumentów: {nieznane}. "
                    f"Dostępne: {sorted(znane_id)}"
                )
    return problemy


def waliduj_pelna_kotwica_subsumpcji(subsumpcje: list) -> list[str]:
    """
    Wymusza standard "pełnej kotwicy subsumpcji" — 5 elementów wg instrukcji
    DanacoRatio (sekcja "Pełna kotwica subsumpcji"):

    | Element       | Wymóg minimalny                                            |
    |---------------|------------------------------------------------------------|
    | Norma         | art. + §/pkt + skrót kodeksu (np. 'art. 286 § 1 k.k.')    |
    | Próg uznania  | (warunkowy) gdy norma ma pojęcie nieostre — kryterium z LEX|
    | Fakt          | konkretny fakt z akt z pinpointem (≥30 znaków)             |
    | Dowód         | identyfikator dokumentu (D-XX) z dodatkowym opisem         |
    | Skutek        | konkretne żądanie procesowe (≥20 znaków, z czasownikiem    |
    |               |  performatywnym: 'wnoszę', 'żądam', 'domagam się')         |

    Pojęcia nieostre wymagające progu uznania (wykrywane w treści normy):
      "rażące", "istotne", "uzasadnione", "wystarczające", "nadmierne",
      "należyta staranność", "dobre obyczaje", "interes publiczny",
      "celowy", "umyślny", "rażąca niedbałość".

    Args:
        subsumpcje: lista subsumpcji z DanacoRatio

    Returns:
        Lista problemów. Pusta = wszystkie subsumpcje mają pełną kotwicę.
    """
    import re

    POJECIA_NIEOSTRE = [
        'rażące', 'rażąca', 'istotn', 'uzasadnion', 'wystarczając',
        'nadmiern', 'należyt', 'dobre obyczaj', 'interes publiczn',
        'celow', 'umyśln', 'niedbałość', 'staranność',
    ]
    NORMA_PATTERN = re.compile(
        r'art\.\s*\d+[a-z]?(?:\s*[§¶]\s*\d+)?\s+'
        r'(?:k\.[a-z]\.?[a-z]?\.?[a-z]?\.?|UKSC|KK[SW]?|PPSA|KSH|KP[CKAW]|KRO|KK|KC|KP)',
        re.IGNORECASE
    )
    SKUTEK_CZASOWNIKI = [
        'wnoszę', 'wnosi', 'żądam', 'żąda', 'domagam', 'domaga',
        'wnoszę o', 'wnoszą', 'wniosek o',
        'zasądzić', 'uchylić', 'oddalić', 'umorzyć', 'przekazać',
        'zmienić', 'zwolnić', 'ustanowić',
    ]
    DOC_ID_PATTERN = re.compile(r'\bD-\d{2,3}\b')

    problemy = []

    for i, sub in enumerate(subsumpcje, 1):
        przedmiot = sub.get('przedmiot', f'#{i}')

        # Element 1: NORMA — pełen format art. X § Y k.X.
        norma = sub.get('norma_prawna', '')
        if not NORMA_PATTERN.search(norma):
            problemy.append(
                f"KOTWICA #{i} ({przedmiot}): norma '{norma}' nie ma pełnego formatu "
                f"(wymagane: 'art. X § Y skrót_kodeksu')"
            )

        # Element 2: PRÓG UZNANIA (warunkowy) — gdy norma zawiera pojęcie nieostre
        norma_lower = norma.lower()
        ma_pojecie_nieostre = any(p in norma_lower for p in POJECIA_NIEOSTRE)
        if ma_pojecie_nieostre:
            prog = sub.get('prog_uznania') or sub.get('kryterium_orzecznicze') or ''
            if not prog or len(prog) < 20:
                problemy.append(
                    f"KOTWICA #{i} ({przedmiot}): norma zawiera pojęcie nieostre, "
                    f"wymagane pole 'prog_uznania' lub 'kryterium_orzecznicze' "
                    f"z LEX_ORZ (≥20 znaków)"
                )

        # Element 3: FAKT — konkretny, ≥30 znaków
        fakty = sub.get('fakty', '')
        if not fakty or len(fakty) < 30:
            problemy.append(
                f"KOTWICA #{i} ({przedmiot}): fakty muszą być konkretne (≥30 znaków), "
                f"jest: {len(fakty) if fakty else 0}"
            )

        # Element 4: DOWÓD — identyfikator dokumentu D-XX musi być w fakty lub zrodla_dokumenty
        zrodla = sub.get('zrodla_dokumenty', [])
        ma_pinpoint_w_faktach = bool(DOC_ID_PATTERN.search(fakty))
        if not zrodla and not ma_pinpoint_w_faktach:
            problemy.append(
                f"KOTWICA #{i} ({przedmiot}): brak dowodu (pinpoint D-XX) — "
                f"ani w 'zrodla_dokumenty', ani w treści 'fakty'"
            )

        # Element 5: SKUTEK — konkretne żądanie procesowe z czasownikiem performatywnym
        skutek = sub.get('skutek') or sub.get('zadanie_procesowe') or sub.get('wynik', '')
        if not skutek or len(skutek) < 20:
            problemy.append(
                f"KOTWICA #{i} ({przedmiot}): brak skutku procesowego (pole 'skutek' "
                f"lub 'zadanie_procesowe', ≥20 znaków)"
            )
        else:
            skutek_lower = skutek.lower()
            ma_czasownik = any(cz in skutek_lower for cz in SKUTEK_CZASOWNIKI)
            if not ma_czasownik:
                problemy.append(
                    f"KOTWICA #{i} ({przedmiot}): skutek '{skutek[:50]}...' bez "
                    f"czasownika performatywnego (wymagane: wnoszę/żądam/zasądzić/"
                    f"uchylić/oddalić/...)"
                )

    return problemy


def waliduj_rejestr_argumentow(rejestr: list) -> list[str]:
    """Walidacja rejestru argumentów."""
    problemy = []
    if len(rejestr) < 3:
        problemy.append(
            f"Rejestr argumentów ma {len(rejestr)} wpisów. Wymagane co najmniej 3 "
            f"(własne atuty, atuty przeciwnika, kontrargumenty)."
        )
    kategorie = {a.get('kategoria') for a in rejestr}
    if 'ATUT_WLASNY' not in kategorie:
        problemy.append(
            "Rejestr argumentów nie zawiera ATUT_WLASNY. Każda sprawa ma argumenty za nami."
        )
    if 'ATUT_PRZECIWNIKA' not in kategorie:
        problemy.append(
            "Rejestr argumentów nie zawiera ATUT_PRZECIWNIKA. "
            "Trzeba znać atuty drugiej strony, żeby je rozbroić."
        )
    for i, arg in enumerate(rejestr, 1):
        kat = arg.get('kategoria')
        if kat and kat not in DOZWOLONE_KATEGORIE_ARGUMENTU:
            problemy.append(
                f"Argument #{i}: kategoria '{kat}' niepoprawna. "
                f"Dozwolone: {sorted(DOZWOLONE_KATEGORIE_ARGUMENTU)}"
            )
        if not arg.get('tresc'):
            problemy.append(f"Argument #{i}: brak treści")
    return problemy


def waliduj_macierz_ryzyka(macierz: list) -> list[str]:
    """Walidacja macierzy ryzyka."""
    problemy = []
    if len(macierz) < 3:
        problemy.append(
            f"Macierz ryzyka ma {len(macierz)} kategorii. Wymagane co najmniej 3 "
            f"(np. PROCESOWE, DOWODOWE, KOSZTOWE)."
        )
    for i, ryz in enumerate(macierz, 1):
        kat = ryz.get('kategoria')
        if kat and kat not in DOZWOLONE_KATEGORIE_RYZYKA:
            problemy.append(
                f"Ryzyko #{i}: kategoria '{kat}' niepoprawna. "
                f"Dozwolone: {sorted(DOZWOLONE_KATEGORIE_RYZYKA)}"
            )
        prof = ryz.get('profil')
        if prof and prof not in DOZWOLONE_PROFILE_RYZYKA:
            problemy.append(
                f"Ryzyko #{i}: profil '{prof}' niepoprawny. "
                f"Dozwolone: {sorted(DOZWOLONE_PROFILE_RYZYKA)}"
            )
        for pole in ('opis', 'mitigacja'):
            if not ryz.get(pole):
                problemy.append(f"Ryzyko #{i}: brak pola '{pole}'")
    return problemy


def waliduj_pvp(pvp: dict) -> list[str]:
    """Walidacja Planu Przewagi Procesowej (PVP A/B/C).

    R9: pole `ocena_ryzyka` w wariantach PVP jest też walidowane wartościowo —
    musi być z DOZWOLONE_PROFILE_RYZYKA (NISKI/ŚREDNI/WYSOKI/KRYTYCZNY).
    Walidacja akceptuje też formy żeńskie/nijakie (NISKIE→NISKI, ŚREDNIA→ŚREDNI)
    przez normalizator enumów.
    """
    problemy = []
    warianty = pvp.get('warianty', {})
    for klucz in ('A', 'B', 'C'):
        if klucz not in warianty:
            problemy.append(
                f"PVP: brak wariantu {klucz}. Wymagane są wszystkie trzy: A, B, C."
            )
            continue
        war = warianty[klucz]
        for pole in ('teoria_sprawy', 'srodki', 'ocena_ryzyka', 'szanse_powodzenia'):
            if not war.get(pole):
                problemy.append(f"PVP wariant {klucz}: brak pola '{pole}'")

        # R9: walidacja wartości ocena_ryzyka
        ocena = war.get('ocena_ryzyka', '')
        if ocena:
            try:
                from danaco_wspolne import normalizuj_potencjal, NIEDOZWOLONA_WARTOSC
                znorm = normalizuj_potencjal(ocena)
                if znorm is NIEDOZWOLONA_WARTOSC:
                    # Spróbuj jeszcze raz: WYSOKI/ŚREDNI/NISKI bezpośrednio
                    ocena_upper = ocena.strip().upper().rstrip('IEAY')
                    map_back = {'WYSOK': 'WYSOKI', 'ŚREDN': 'ŚREDNI',
                                'SREDN': 'ŚREDNI', 'NISK': 'NISKI',
                                'KRYTYCZN': 'KRYTYCZNY'}
                    if ocena_upper not in map_back:
                        problemy.append(
                            f"PVP wariant {klucz}: ocena_ryzyka '{ocena}' "
                            f"nie z {sorted(DOZWOLONE_PROFILE_RYZYKA)}"
                        )
            except ImportError:
                pass
    return problemy


def waliduj_rekomendacje(rekomendacja: dict) -> list[str]:
    """Walidacja rekomendacji strategicznej."""
    problemy = []
    if not rekomendacja.get('wybrany_wariant'):
        problemy.append("Rekomendacja: brak wybranego wariantu (A/B/C)")
    if rekomendacja.get('wybrany_wariant') not in {'A', 'B', 'C', None}:
        problemy.append(
            f"Rekomendacja: wybrany_wariant '{rekomendacja['wybrany_wariant']}' "
            f"musi być A, B lub C"
        )
    uzas = rekomendacja.get('uzasadnienie', '')
    if len(uzas) < 30:
        problemy.append(
            f"Rekomendacja: uzasadnienie zbyt krótkie ({len(uzas)} znaków, "
            f"wymagane ≥30). Sformułuj merytorycznie."
        )
    return problemy


def auto_wzmocnij_z_lex(
    subsumpcje: list,
    max_orzeczen_per_subsumpcja: int = 2,
    max_linii_per_subsumpcja: int = 1,
    tylko_aktualne: bool = True,
) -> list:
    """
    Dla każdej subsumpcji wyszukuje wzmocnienia z bazy Danaco LEX.
    Zwraca listę wzmocnień gotowych do zapisu w vault.
    
    Pole 'norma_prawna' subsumpcji jest kluczem wyszukiwania (np. "art. 300 § 2 k.k.").
    Gdy norma jest złożona (np. "art. 300 §2 k.k. w zw. z art. 12 §1 k.k.")
    rozdziela na pojedyncze przepisy i szuka osobno.
    
    Returns:
        Lista wzmocnień: [{typ, sygnatura/tytul, sad, data, status, kotwica_subsumpcji_idx}]
    """
    nav = _get_lex_navigator()
    if nav is None:
        return []
    
    wzmocnienia = []
    for idx_sub, sub in enumerate(subsumpcje, 1):
        norma = sub.get('norma_prawna', '')
        if not norma:
            continue
        # Rozbij złożone normy ("art. X w zw. z art. Y") na pojedyncze
        przepisy = re.split(r'\s+w\s+zw\.\s+z\s+|\s+i\s+', norma)
        for przepis in przepisy:
            przepis = przepis.strip()
            if not przepis:
                continue
            wynik = nav.wzmocnij(
                przepis,
                max_orzeczen=max_orzeczen_per_subsumpcja,
                max_linii=max_linii_per_subsumpcja,
                tylko_aktualne=tylko_aktualne,
            )
            for w in wynik:
                w['kotwica_subsumpcji'] = idx_sub
                w['przepis_kluczowy'] = przepis
                wzmocnienia.append(w)
    
    return wzmocnienia


def uruchom_ratio(
    root: str,
    sygnatura: str,
    subsumpcje: list,
    rejestr_argumentow: list,
    macierz_ryzyka: list,
    pvp: dict,
    rekomendacja: dict,
    wzmocnienia: list = None,
    material_do_pisma: dict = None,
    auto_wzmocnij_z_lex_flag: bool = False,
    force: bool = False,
) -> dict:
    """
    Uruchamia DanacoRatio: subsumpcja, weryfikacja, rejestr, macierz, PVP, rekomendacja.

    Args:
        root: Katalog danych
        sygnatura: Sygnatura sprawy (Brief i Compas już wykonane)
        subsumpcje: Lista dictów: {przedmiot, norma_prawna, fakty, wynik, zrodla_dokumenty}
        rejestr_argumentow: Lista dictów: {kategoria, tresc, znacznik_dokumentu}
        macierz_ryzyka: Lista dictów: {kategoria, profil, opis, mitigacja}
        pvp: dict {warianty: {A: {...}, B: {...}, C: {...}}}
        rekomendacja: dict {wybrany_wariant, uzasadnienie}
        wzmocnienia: Opcjonalna lista ręcznie podanych wzmacniaczy
        material_do_pisma: Opcjonalny gotowy materiał do Drafta
        auto_wzmocnij_z_lex_flag: Gdy True — auto-wyszukuje orzecznictwo z bazy Danaco LEX
                                   dla każdej normy w subsumpcjach
        force: Ignoruj średnie wymuszenia

    Raises:
        RatioError: Gdy walidacja nie przeszła
    """
    idx = DanacoIndex(root, sygnatura)
    naglowek, dokumenty = _waliduj_kontekst_wstepny(idx)
    dokumenty_lista = dokumenty.get('lista', [])

    # Twarda walidacja
    problemy = []
    problemy.extend(waliduj_subsumpcje(subsumpcje, dokumenty_lista))
    problemy.extend(waliduj_rejestr_argumentow(rejestr_argumentow))
    problemy.extend(waliduj_macierz_ryzyka(macierz_ryzyka))
    problemy.extend(waliduj_pvp(pvp))
    problemy.extend(waliduj_rekomendacje(rekomendacja))

    if problemy and not force:
        raise RatioError(
            "DanacoRatio: walidacja analizy prawnej nie przeszła. Operator musi naprawić:\n  - "
            + "\n  - ".join(problemy)
        )
    elif problemy and force:
        print(f"⚠ Pominięto {len(problemy)} ostrzeżeń (--force)", file=sys.stderr)

    # Zapis wszystkich elementów analizy
    idx.save('subsumpcje', {'lista': subsumpcje, 'liczba': len(subsumpcje)})
    idx.save('rejestr_argumentow', {'lista': rejestr_argumentow, 'liczba': len(rejestr_argumentow)})
    idx.save('macierz_twardych_danych', idx.load('macierz_twardych_danych') or {})  # zachowuje wcześniejsze ustalenia operatora
    idx.save('macierz_ryzyka', {'lista': macierz_ryzyka, 'liczba': len(macierz_ryzyka)})
    idx.save('sciezki_wygrywajace', pvp)
    idx.save('rekomendacja_strategiczna', rekomendacja)
    idx.save('strategia_zatwierdzona', {
        'wariant': rekomendacja.get('wybrany_wariant'),
        'data_zatwierdzenia': datetime.now().isoformat(),
    })

    if wzmocnienia:
        idx.save('wzmocnienia', {'lista': wzmocnienia, 'liczba': len(wzmocnienia)})

    # Auto-wzmocnienia z bazy Danaco LEX
    auto_wzm = []
    if auto_wzmocnij_z_lex_flag:
        auto_wzm = auto_wzmocnij_z_lex(subsumpcje)
        if auto_wzm:
            # Połącz z ręcznymi wzmocnieniami (jeśli były)
            wszystkie = list(wzmocnienia or []) + auto_wzm
            idx.save('wzmocnienia', {'lista': wszystkie, 'liczba': len(wszystkie),
                                       'auto_z_lex': len(auto_wzm),
                                       'reczne': len(wzmocnienia or [])})

        # Flush LEX_TRACE z nawigatora do vault (persystencja per sygnatura).
        # nav._lex_navigator to globalny singleton modułu Ratio — po wzmocnieniach
        # zawiera wszystkie wpisy trace dla tej sesji. Zapisujemy do
        # _lex_trace.json sprawy dla późniejszej walidacji w Audit Gate 3.
        try:
            nav = _get_lex_navigator()
            if nav is not None and hasattr(nav, 'get_trace'):
                wpisy_trace = nav.get_trace()
                if wpisy_trace:
                    idx.append_lex_trace(wpisy_trace)
                    nav.reset_trace()  # czyść po flushu — nast. sprawa zacznie czysto
        except Exception:
            # Persystencja trace jest pomocnicza, nie blokuje pipeline
            pass

    # material_do_pisma — kotwice subsumpcji gotowe do Drafta
    if material_do_pisma:
        idx.save('material_do_pisma', material_do_pisma)
    else:
        # Auto-kompozycja minimalnego materiału
        idx.save('material_do_pisma', {
            'kotwice_subsumpcji': subsumpcje,
            'argumenty_kluczowe': [a for a in rejestr_argumentow if a.get('kategoria') == 'ATUT_WLASNY'],
            'kontrargumenty': [a for a in rejestr_argumentow if a.get('kategoria') == 'KONTRARGUMENT'],
            'profil_pisma': 'apelacja' if naglowek.get('rezim') == 'karny' else 'pozew',  # heurystyka
        })

    # Update meta
    idx.save('_meta_etap', {'etap': 'RATIO_OK → DRAFT'})
    idx.save('_meta_numer_punktu_kontrolnego', {'numer_punktu_kontrolnego': 3})
    idx.checkpoint('po-ratio')

    return {
        'ok': True,
        'sygnatura': sygnatura,
        'liczba_subsumpcji': len(subsumpcje),
        'liczba_argumentow': len(rejestr_argumentow),
        'liczba_ryzyk': len(macierz_ryzyka),
        'wybrany_wariant': rekomendacja.get('wybrany_wariant'),
        'liczba_wzmocnien': len(wzmocnienia or []) + len(auto_wzm),
        'liczba_auto_wzmocnien_lex': len(auto_wzm),
        'checkpoint': 'po-ratio',
        'ostrzezenia': problemy if force else [],
        'nastepny_modul': {
            'modul': 'DanacoDraft',
            'instrukcja': 'danaco_draft/instrukcja.md',
            'skrypt': 'danaco_draft/draft.py',
            'opis': 'Kompilacja pisma procesowego',
        },
        'komunikat': (
            f"DanacoRatio OK — sprawa {sygnatura}: {len(subsumpcje)} subsumpcji, "
            f"{len(rejestr_argumentow)} argumentów, {len(macierz_ryzyka)} ryzyk, "
            f"strategia {rekomendacja.get('wybrany_wariant')}. "
            f"Następny krok: wczytaj danaco_draft/instrukcja.md i wywołaj danaco_draft/draft.py."
        ),
    }


def cli():
    import argparse, json
    ap = argparse.ArgumentParser(description='DanacoRatio — analiza prawna')
    ap.add_argument('--root', required=True)
    ap.add_argument('--sygnatura', required=True)
    ap.add_argument('--analiza-json', required=True,
                    help='Plik JSON z {subsumpcje, rejestr_argumentow, macierz_ryzyka, pvp, rekomendacja, wzmocnienia?}')
    ap.add_argument('--auto-wzmocnij-z-lex', action='store_true',
                    help='Auto-wyszukaj orzecznictwo z bazy Danaco LEX dla każdej normy w subsumpcjach')
    ap.add_argument('--force', action='store_true')
    args = ap.parse_args()

    plik = json.loads(Path(args.analiza_json).read_text(encoding='utf-8'))
    try:
        wynik = uruchom_ratio(
            root=args.root,
            sygnatura=args.sygnatura,
            subsumpcje=plik['subsumpcje'],
            rejestr_argumentow=plik['rejestr_argumentow'],
            macierz_ryzyka=plik['macierz_ryzyka'],
            pvp=plik['pvp'],
            rekomendacja=plik['rekomendacja'],
            wzmocnienia=plik.get('wzmocnienia'),
            material_do_pisma=plik.get('material_do_pisma'),
            auto_wzmocnij_z_lex_flag=args.auto_wzmocnij_z_lex,
            force=args.force,
        )
        print(json.dumps(wynik, ensure_ascii=False, indent=2))
        sys.exit(0)
    except RatioError as e:
        print(f"\n✗ {e}", file=sys.stderr)
        sys.exit(2)


if __name__ == '__main__':
    cli()
