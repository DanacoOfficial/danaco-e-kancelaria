#!/usr/bin/env python3
"""
DanacoSubsumpcja — silnik analizy prawnej.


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
- Bramka źródłowa: każde twierdzenie ma identyfikator dokumentu źródłowego (D-XX)

ŚREDNIE wymuszenia (--force możliwy):
- Wzmacnianie orzecznictwem (gdy operator skupia się na prostym piśmie)
- Analiza kosztowa (opcjonalna w trybie pisma)
- Taktyka rozprawowa (tylko gdy zaplanowana rozprawa)

Po Ratio zapisuje w vault:
  subsumpcje, weryfikacja_przeslanek, rejestr_argumentow, macierz_ryzyka,
  sciezki_wygrywajace, rekomendacja_strategiczna, strategia_zatwierdzona,
  material_do_pisma (gotowy do Drafta), wzmocnienia
"""
from danaco_wspolne.log import get_logger
_log = get_logger(__name__)

import re
import sys
from datetime import datetime
from pathlib import Path

SILNIK_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(SILNIK_ROOT))
sys.path.insert(0, str(SILNIK_ROOT / 'skrypty'))

from danaco_index.index import DanacoIndex

# Nawigator LEX wstrzykiwany przez warstwę serwera (ServerContext._nav).
# Moduł `lex_query` żyje w runtime serwera, nie w drzewie pluginu — dlatego
# zamiast importować go na sztywno (ModuleNotFoundError offline), przyjmujemy
# instancję z zewnątrz przez `ustaw_lex_navigator(nav)`.
_lex_navigator = None


def ustaw_lex_navigator(nav) -> None:
    """Wstrzykuje realny LexNavigator (z ServerContext) do silnika Ratio.

    Naprawa W-lex-5: auto_wzmocnij_z_lex było martwe (twarde `return None`),
    przez co zamierzony automatyczny wzmacniacz „orzecznictwo per subsumpcja"
    nie istniał. Teraz nawigator jest wstrzykiwany przez serwer; gdy nie
    ustawiono — funkcja degraduje się świadomie (zwraca [], NIE udaje wzmocnień).
    """
    global _lex_navigator
    _lex_navigator = nav


def _get_lex_navigator():
    """Zwraca wstrzyknięty LexNavigator albo None (auto_wzmocnij_z_lex → []).

    Naprawa W-lex-5: zamiast twardego `return None` zwracamy nawigator ustawiony
    przez `ustaw_lex_navigator`. Sygnatura realnego `lex_query.LexNavigator`
    to `wzmocnij(akt, numer, limit=...)` — adapter w `auto_wzmocnij_z_lex`
    rozbija normę na (akt, numer) i woła ją zgodnie.
    """
    return _lex_navigator


# Element NORMA kotwicy — rozbicie „art. X § Y k.c." na (akt, numer) dla LEX.
_NORMA_AKT_NUMER = re.compile(
    r'art\.?\s*(\d+[a-z]?)(?:\s*[§¶]\s*\d+)?\s+'
    r'(k\.[a-z.]+|[A-ZĄĆĘŁŃÓŚŻ]{2,})',
    re.IGNORECASE
)


def _rozbij_norme(norma: str):
    """Zwraca (akt, numer) z brzmienia normy albo (None, None).

    Naprawa W-lex-3/W-lex-5: pozwala zapytać LEX o ISTNIENIE normy, nie tylko
    sprawdzić jej FORMAT regexem. Np. 'art. 415 k.c.' → ('k.c.', '415')."""
    if not norma:
        return None, None
    m = _NORMA_AKT_NUMER.search(norma)
    if not m:
        return None, None
    numer, akt = m.group(1), m.group(2)
    return akt.strip().lower(), numer.strip()


def waliduj_zakotwiczenie_norm_w_lex(subsumpcje: list, nav=None) -> list[str]:
    """Naprawa W-lex-3: NORMA kotwicy zakotwiczona w REALNYM prawie, nie tylko
    w formacie regexu.

    Kanon (METODYKA §6.1 / KANON-A): wiedza prawna WYŁĄCZNIE z bazy Danaco LEX
    z prowenancją, „zero cytatu z pamięci". Sam poprawny format `art. X k.c.`
    nie dowodzi, że norma istnieje — zmyślona, lecz formatowo poprawna norma
    przechodziła walidację.

    Egzekwuje zakotwiczenie na DWA sposoby (alternatywa — wystarczy jeden):
      1. ślad LEX na subsumpcji: pole `lex_trace`/`lex_ref`/`prowenancja_normy`
         (znacznik, że normę pobrano z bazy — zostawia go DanacoLex),
      2. gdy wstrzyknięto nawigator (`nav`) — twarde sprawdzenie istnienia
         normy w lex.db (`nav.pokaz_artykul(akt, numer)`).

    Gdy nawigatora brak I brak śladu — zgłasza problem (fail-closed: brak
    dowodu zakotwiczenia ≠ zakotwiczona). To NIE mierzy formatu (robi to
    `waliduj_pelna_kotwica_subsumpcji`), lecz REALNE oparcie w prawie.
    """
    if nav is None:
        nav = _get_lex_navigator()
    problemy = []
    for i, sub in enumerate(subsumpcje, 1):
        przedmiot = sub.get('przedmiot', f'#{i}')
        norma = sub.get('norma_prawna', '')
        if not norma:
            continue  # brak normy łapie waliduj_subsumpcje/kotwica
        ma_slad = any(
            sub.get(p) for p in ('lex_trace', 'lex_ref', 'prowenancja_normy',
                                  'zrodlo_lex', 'lex_oznaczenie')
        )
        if ma_slad:
            continue
        if nav is not None:
            akt, numer = _rozbij_norme(norma)
            istnieje = False
            if akt and numer:
                try:
                    art = nav.pokaz_artykul(akt, numer)
                    istnieje = bool(art) and bool(
                        (art.get('tekst') or art.get('oznaczenie'))
                        if isinstance(art, dict) else art
                    )
                except Exception as _exc:  # noqa: BLE001
                    _log.warning("Ratio: sprawdzenie normy '%s' w LEX nie powiodło "
                                 "się: %r", norma, _exc)
                    istnieje = False
            if not istnieje:
                problemy.append(
                    f"KOTWICA #{i} ({przedmiot}): norma '{norma}' nie została "
                    f"odnaleziona w bazie LEX ani nie niesie śladu zakotwiczenia "
                    f"(lex_trace/lex_ref). Zakotwicz normę przez DanacoLex "
                    f"(zero cytatu z pamięci)."
                )
        else:
            problemy.append(
                f"KOTWICA #{i} ({przedmiot}): brak śladu zakotwiczenia normy "
                f"'{norma}' w LEX (pole lex_trace/lex_ref/prowenancja_normy). "
                f"Format normy to nie dowód jej istnienia — pobierz ją z bazy "
                f"Danaco LEX przez DanacoLex."
            )
    return problemy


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

# W-lex-4 (DRUGA_FALA): GĘSTOŚĆ PRAWNA per teza — producent typowanych norm.
# Kanon (RATIO_DIAGNOSTYKA / instrukcja DanacoSubsumpcja): każda teza (subsumpcja)
# powinna nieść ≥5 norm BAZOWYCH/oczywistych i ≥3 norm DODATKOWYCH/nieoczywistych.
# Walidator etapu (danaco_audit/walidatory_etapow.py) egzekwuje to JUŻ „gdy
# obecne" (pola _POLA_NORM_*), a kontrakt + progi.RATIO_DIAGNOSTYKA deklarują
# wartości — brakowało jednak PRODUCENTA/egzekutora wewnątrz samego DanacoSubsumpcja.
# Te aliasy są spójne kształtem z _POLA_NORM_OCZYWISTYCH/_NIEOCZYWISTYCH walidatora
# etapu (ta sama warstwa danych konsumowana po obu stronach mostu).
POLA_NORM_OCZYWISTYCH = ('normy_oczywiste', 'normy_bazowe', 'normy_glowne')
POLA_NORM_NIEOCZYWISTYCH = ('normy_nieoczywiste', 'normy_dodatkowe', 'normy_pomocnicze')

DOZWOLONE_KATEGORIE_ARGUMENTU = {
    'ATUT_WLASNY',         # argument za naszym stanowiskiem
    'ATUT_PRZECIWNIKA',    # argument przeciwko nam
    'KONTRARGUMENT',       # nasza odpowiedź na atut przeciwnika
    'NEUTRALNY',           # bez wyraźnej polaryzacji
}


class RatioError(RuntimeError):
    """Błąd wymuszenia DanacoSubsumpcja."""
    pass


def _waliduj_kontekst_wstepny(idx: DanacoIndex) -> None:
    """Sprawdza czy Brief i Compas są wykonane."""
    naglowek = idx.load('naglowek_sprawy')
    if not naglowek or not naglowek.get('sygnatura'):
        raise RatioError(
            "DanacoSubsumpcja: brak nagłówka sprawy. Najpierw uruchom DanacoBrief."
        )
    dokumenty = idx.load('dokumenty')
    if not dokumenty or not dokumenty.get('lista'):
        raise RatioError(
            "DanacoSubsumpcja: brak inwentarza dokumentów. Najpierw uruchom DanacoCompas."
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
        # Bramka źródłowa: identyfikatory dokumentów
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
    DanacoSubsumpcja (sekcja "Pełna kotwica subsumpcji"):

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
        subsumpcje: lista subsumpcji z DanacoSubsumpcja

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


def _ile_norm_w_subsumpcji(sub: dict, pola: tuple):
    """Liczba norm zadeklarowanych w subsumpcji pod jednym z pól `pola`.

    Zwraca None gdy ŻADNE pole gęstości nie występuje (model nie produkuje tej
    warstwy — NIE karzemy fałszywym FAIL dla starych danych); int (także 0) gdy
    pole obecne. Wartość listowa liczona po długości, skalarna/string = 1.
    Spójne semantyką z danaco_audit/walidatory_etapow._ile_norm."""
    if not isinstance(sub, dict):
        return None
    obecne = False
    suma = 0
    for p in pola:
        if p in sub:
            obecne = True
            v = sub.get(p)
            if isinstance(v, (list, tuple, set)):
                suma += len(v)
            elif v:
                suma += 1
    return suma if obecne else None


def waliduj_gestosc_norm_per_teza(subsumpcje: list) -> list[str]:
    """Naprawa W-lex-4 (DRUGA_FALA): GĘSTOŚĆ PRAWNA subsumpcji egzekwowana
    u PRODUCENTA (DanacoSubsumpcja), nie tylko deklarowana w kontrakcie.

    Kanon (RATIO_DIAGNOSTYKA / instrukcja DanacoSubsumpcja §„gęstość prawna"): każda
    teza powinna nieść ≥5 norm bazowych/oczywistych oraz ≥3 normy
    dodatkowe/nieoczywiste. Próg był zadeklarowany w kontrakcie ORAZ ogłaszany
    jako „egzekwowany kodem", lecz JEDYNYM egzekutorem był walidator ETAPU
    (`danaco_audit/walidatory_etapow`), który liczy tę warstwę „gdy obecna" —
    a w samym silniku Ratio nikt jej nie produkował ani nie sprawdzał (cicha luka
    producenta odnotowana w `_LUKI_POKRYCIA`).

    Semantyka ADDYTYWNA i wstecznie kompatybilna (zgodna z walidatorem etapu):
      • gdy ŻADNA subsumpcja nie niesie warstwy norm (pola POLA_NORM_*) —
        funkcja NIE zgłasza nic (stare dane / prosty tryb pisma przechodzą bez
        zmian; brak fałszywego FAIL),
      • gdy warstwa jest obecna choć w jednej tezie — bramką jest NAJSŁABSZA teza
        (minimum liczby norm po wszystkich tezach niosących warstwę): łańcuch jest
        tak mocny, jak jego najsłabsze ogniwo.

    Progi czytane z `progi.RATIO_DIAGNOSTYKA` (jedyne źródło prawdy); gdy moduł
    progów niedostępny (środowisko częściowe/offline) — świadoma degradacja do
    wartości kanonicznych 5/3.

    Args:
        subsumpcje: lista subsumpcji z DanacoSubsumpcja

    Returns:
        Lista problemów. Pusta = gęstość spełniona albo warstwa norm nieobecna.
    """
    min_oczywistych, min_nieoczywistych = 5, 3
    try:
        from danaco_wspolne import progi as _progi
        rd = getattr(_progi, 'RATIO_DIAGNOSTYKA', {})
        min_oczywistych = int(rd.get('min_norm_oczywistych_per_teza', min_oczywistych))
        min_nieoczywistych = int(rd.get('min_norm_nieoczywistych_per_teza', min_nieoczywistych))
    except (ImportError, ValueError, TypeError) as _exc:
        # Zależność opcjonalna / nietypowa wartość progu — świadoma graceful
        # degradation do progów kanonicznych (komponent działa, nie wybucha).
        _log.debug("Ratio: progi RATIO_DIAGNOSTYKA niedostępne (%r) — kanon 5/3", _exc)

    problemy = []
    for i, sub in enumerate(subsumpcje, 1):
        przedmiot = sub.get('przedmiot', f'#{i}') if isinstance(sub, dict) else f'#{i}'
        n_ocz = _ile_norm_w_subsumpcji(sub, POLA_NORM_OCZYWISTYCH)
        n_nieocz = _ile_norm_w_subsumpcji(sub, POLA_NORM_NIEOCZYWISTYCH)
        # Warstwa nieobecna w tej tezie → nie karzemy (kompatybilność wsteczna).
        if n_ocz is not None and n_ocz < min_oczywistych:
            problemy.append(
                f"GĘSTOŚĆ #{i} ({przedmiot}): {n_ocz} norm oczywistych/bazowych, "
                f"wymagane ≥{min_oczywistych} per teza (pole 'normy_oczywiste'/"
                f"'normy_bazowe'). Zakotwicz normy przez DanacoLex."
            )
        if n_nieocz is not None and n_nieocz < min_nieoczywistych:
            problemy.append(
                f"GĘSTOŚĆ #{i} ({przedmiot}): {n_nieocz} norm nieoczywistych/"
                f"dodatkowych, wymagane ≥{min_nieoczywistych} per teza (pole "
                f"'normy_nieoczywiste'/'normy_dodatkowe')."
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
            except ImportError as _exc:
                # Zależność opcjonalna niedostępna — świadoma graceful
                # degradation (komponent działa w trybie ograniczonym).
                _log.debug("Świadome wyciszenie wyjątku w %s: %r", __name__, _exc)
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

    # Naprawa W-lex-5: realny LexNavigator ma sygnaturę wzmocnij(akt, numer, limit),
    # nie wzmocnij(przepis, max_orzeczen=..., max_linii=..., tylko_aktualne=...).
    # Rozbijamy normę na (akt, numer) i wołamy nawigator zgodnie z jego API.
    limit = max(1, int(max_orzeczen_per_subsumpcja) + int(max_linii_per_subsumpcja))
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
            akt, numer = _rozbij_norme(przepis)
            if not akt or not numer:
                continue
            try:
                wynik = nav.wzmocnij(akt, numer, limit) or []
            except Exception as _exc:  # noqa: BLE001
                _log.warning("Ratio: auto-wzmocnienie '%s' nie powiodło się: %r",
                             przepis, _exc)
                continue
            for w in wynik:
                if not isinstance(w, dict):
                    continue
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
    Uruchamia DanacoSubsumpcja: subsumpcja, weryfikacja, rejestr, macierz, PVP, rekomendacja.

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
    # audyt v2 #8/#5: pełna kotwica 5-elementowa była zdefiniowana, ale NIGDY
    # nie wpięta w pipeline (martwy walidator) → „kotwica 5-el niewymuszane".
    # Wpinamy u źródła; respektuje force jak pozostałe walidatory.
    problemy.extend(waliduj_pelna_kotwica_subsumpcji(subsumpcje))
    # Naprawa W-lex-3: NORMA musi być zakotwiczona w REALNYM prawie (ślad LEX
    # lub istnienie w lex.db), nie tylko w formacie regexu. Respektuje `force`
    # jak pozostałe walidatory (poniżej).
    problemy.extend(waliduj_zakotwiczenie_norm_w_lex(subsumpcje))
    # Naprawa W-lex-4 (DRUGA_FALA): GĘSTOŚĆ PRAWNA per teza (≥5 norm
    # oczywistych + ≥3 nieoczywiste) egzekwowana TERAZ u producenta. Addytywne:
    # gdy subsumpcje nie niosą warstwy norm — bez efektu (kompatybilność wsteczna);
    # gdy niosą — najsłabsza teza decyduje. Respektuje `force` jak reszta.
    problemy.extend(waliduj_gestosc_norm_per_teza(subsumpcje))
    problemy.extend(waliduj_rejestr_argumentow(rejestr_argumentow))
    problemy.extend(waliduj_macierz_ryzyka(macierz_ryzyka))
    problemy.extend(waliduj_pvp(pvp))
    problemy.extend(waliduj_rekomendacje(rekomendacja))

    if problemy and not force:
        raise RatioError(
            "DanacoSubsumpcja: walidacja analizy prawnej nie przeszła. Operator musi naprawić:\n  - "
            + "\n  - ".join(problemy)
        )
    elif problemy and force:
        _log.warning("Ratio: pominięto %d ostrzeżeń (--force)", len(problemy))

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
        except Exception as _exc:
            # Persystencja trace jest pomocnicza, nie blokuje pipeline, ALE
            # audyt v2 #3: nie wyciszać cicho — brak metody/przelotki maskował
            # zerwany przepływ LEX_TRACE przez miesiące. Loguj jako warning.
            _log.warning("Ratio: nie udało się zapisać LEX_TRACE (%s): %r", __name__, _exc)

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
            f"DanacoSubsumpcja OK — sprawa {sygnatura}: {len(subsumpcje)} subsumpcji, "
            f"{len(rejestr_argumentow)} argumentów, {len(macierz_ryzyka)} ryzyk, "
            f"strategia {rekomendacja.get('wybrany_wariant')}. "
            f"Następny krok: wczytaj danaco_draft/instrukcja.md i wywołaj danaco_draft/draft.py."
        ),
    }


def cli():
    import argparse, json
    ap = argparse.ArgumentParser(description='DanacoSubsumpcja — analiza prawna')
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
