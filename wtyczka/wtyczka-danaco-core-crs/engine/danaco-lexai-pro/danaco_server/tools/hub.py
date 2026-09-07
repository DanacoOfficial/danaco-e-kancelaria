# -*- coding: utf-8 -*-
"""Most DanacoHUB (hub_*) + moduły analityczne i obsługa toku sprawy
(styl_*, koszty_*, egzekucja_*, proc_*, strategia_*, contra_*, terminy_*,
wynik_*, prognoza_*, ugoda_*, intake_*, doreczenia_*).

Fundament M1 (MASTER §5/§6.5): hub_pulpit (N7), sentinel_probe (N1),
ugoda_zbiorcza (N3 — warstwa nad prognoza/ugoda), czat_klasyfikuj + czat_* (N8 A–D)."""
from __future__ import annotations

from ..core.envelope import DanacoError, narzedzie


# ════════════════════════════════════════════════════════════════════════════
#  N8 — DanacoChat: typologia wiadomości A–E i guard reanalizy (MASTER §5/§6.4)
# ════════════════════════════════════════════════════════════════════════════
# Pięć typów (MASTER §5 N8). Backend M1 obsługuje A–D; E (reanaliza/zastrzeżenia)
# jest klasyfikowany, lecz wykonanie pętli reanalizy należy do M2 (orchestrator).
CZAT_TYPY = ("zapytanie", "korekta_danych", "korekta_artefaktu",
             "zlecenie_etapu", "zgloszenie_zastrzezen")
# Sekcje vault, które wiadomość operatora MOŻE zmienić (guard C-3) — i te chronione.
# 'meta' nigdy nie jest pisalna przez czat; 'terminy/ewidencja/akta' są danymi
# wejściowymi/twardymi (chronione przed nadpisaniem reanalizą — MASTER §6.4 C-3).
CZAT_SEKCJE_CHRONIONE = ("meta", "terminy", "ewidencja", "akta", "chronologia")
# Typ → sekcja docelowa zmiany (B koryguje dane, C koryguje artefakt-briefing).
CZAT_TYP_DO_SEKCJI = {
    "korekta_danych": "notatki_operatora",
    "korekta_artefaktu": "briefing",
}
# Heurystyka klasyfikacji (router czat_klasyfikuj, MASTER §5: „rozpoznaje typ D vs E").
_CZAT_WZORCE = (
    ("zlecenie_etapu", ("uruchom", "wykonaj etap", "przejdz do", "zlec", "odpal",
                        "wygeneruj pismo", "przeprowadz audyt", "policz prognoz")),
    ("zgloszenie_zastrzezen", ("nie zgadzam", "blad w analiz", "zastrzezen",
                               "przeanalizuj ponownie", "reanaliz", "to jest zle",
                               "popraw analiz", "zawroc")),
    ("korekta_artefaktu", ("popraw pismo", "zmien w pismie", "popraw brief",
                           "popraw artefakt", "w tezie", "w uzasadnieniu")),
    ("korekta_danych", ("popraw dane", "zmien wartosc", "bledna data", "to nie",
                        "wlasciwie", "sprostuj", "korekta")),
)


def _czat_klasyfikuj(tresc: str) -> dict:
    """Klasyfikuje wiadomość operatora do typu A–E (router N8) heurystyką słów
    kluczowych; pytanie bez sygnału zmiany = A (zapytanie). Zwraca {typ, pewnosc,
    sygnaly[]}. Determinizm: pierwsze trafione wzorce w kolejności priorytetu."""
    t = (tresc or "").lower().strip()
    if not t:
        return {"typ": "zapytanie", "pewnosc": "niska", "sygnaly": []}
    for typ, wzorce in _CZAT_WZORCE:
        traf = [w for w in wzorce if w in t]
        if traf:
            return {"typ": typ, "pewnosc": "wysoka" if len(traf) > 1 else "srednia",
                    "sygnaly": traf}
    # brak sygnału zmiany/zlecenia → typ A (zapytanie informacyjne)
    return {"typ": "zapytanie", "pewnosc": "srednia", "sygnaly": []}


# ────────────────────────────────────────────────────────────────────────────
#  N7 — projekcja 17 sekcji vault 2.2 (czysta, bez I/O — testowalna)
# ────────────────────────────────────────────────────────────────────────────
def _pulpit_projekcja(S, cel: dict, tryb: str) -> dict:
    """Projektuje rekord sprawy `cel` (vault.cases[]) na kontrakt 17 sekcji 2.2.

    JEDNO ŹRÓDŁO PRAWDY nazw/mapowania: kanon w danaco_most.skrzynka
    (VAULT_2_2_SEKCJE, POLA_SYNC_DO_SEKCJI_2_2, stempel_2_2). Dla każdej sekcji
    bierze dane z (a) sekcji obecnej wprost w rekordzie, albo (b) złożenia płaskich
    pól POLA_SYNC zmapowanych na tę sekcję — bez utraty istniejącej, działającej
    projekcji analitycznej. `wymaga_uzupelnienia` per sekcja liczy stempel_2_2
    (świato szare pulpitu). tryb 'terminy' zwraca wyłącznie sekcję terminy + światła."""
    # status wymaga_uzupelnienia per sekcja — kanon stempel_2_2 (nie duplikujemy
    # logiki: stemplujemy KOPIĘ, by nie mutować rekordu vault przy odczycie).
    import copy
    kopia = copy.deepcopy(cel)
    S.stempel_2_2(kopia)
    status = (kopia.get("meta") or {}).get("sekcje_status") or {}

    def _dane_sekcji(sekcja: str):
        # (a) sekcja obecna wprost w rekordzie 2.2
        wart = cel.get(sekcja)
        if wart not in (None, "", [], {}, ()):
            return wart
        # (b) złożenie z płaskich pól POLA_SYNC mapowanych na tę sekcję
        zlozone = {}
        for pole, sek in S.POLA_SYNC_DO_SEKCJI_2_2.items():
            if sek != sekcja:
                continue
            w = cel.get(pole)
            if w not in (None, "", [], {}, ()):
                zlozone[pole] = w
        return zlozone or None

    if tryb == "terminy":
        terminy = _dane_sekcji("terminy") or []
        return {
            "sygnatura": cel.get("sygnatura"),
            "folder": cel.get("folder"),
            "tryb": tryb,
            "terminy": terminy,
            "swiatla_terminow": _swiatla_terminow(terminy),
            "wymaga_uzupelnienia": bool(
                (status.get("terminy") or {}).get("wymaga_uzupelnienia", True)),
        }

    sekcje = {}
    for sekcja in S.VAULT_2_2_SEKCJE:
        sekcje[sekcja] = {
            "dane": _dane_sekcji(sekcja),
            "wymaga_uzupelnienia": bool(
                (status.get(sekcja) or {}).get("wymaga_uzupelnienia", True)),
            # światło szare = sekcja pusta (kontrakt 2.2 reguła 1)
            "swiatlo": "szary" if (status.get(sekcja) or {}).get(
                "wymaga_uzupelnienia", True) else "zielony",
        }
    return {
        "sygnatura": cel.get("sygnatura"),
        "folder": cel.get("folder"),
        "tryb": tryb,
        "api_version": kopia.get("api_version"),
        "schema_wersja": (kopia.get("meta") or {}).get("schema_wersja"),
        "etap_biezacy": (cel.get("meta") or {}).get("etap_biezacy") or cel.get("etap"),
        "sekcje": sekcje,
        "swiatla_terminow": _swiatla_terminow(_dane_sekcji("terminy") or []),
        "meta": cel.get("meta") or {},
    }


def _swiatla_terminow(terminy) -> dict:
    """Sygnały świateł terminów dla pulpitu: liczy najbliższy upływ i poziom alertu
    z węzłów czasu (pola data/uplywa_* normalizowane przez most). Czysta agregacja
    — nie liczy dni od nowa (to robi magistrala terminów), zlicza poziomy alertu
    obecne w węzłach. Zwraca {liczba, po_terminie, pilne_30d, najblizszy}."""
    if not isinstance(terminy, list):
        return {"liczba": 0, "po_terminie": 0, "pilne_30d": 0, "najblizszy": None}
    po_terminie = pilne = 0
    najblizszy = None
    for w in terminy:
        if not isinstance(w, dict):
            continue
        poziom = str(w.get("alert") or w.get("poziom_alertu") or "").lower()
        dni = w.get("dni_pozostale")
        if "po_terminie" in poziom or "przeterm" in poziom or (
                isinstance(dni, (int, float)) and dni < 0):
            po_terminie += 1
        elif "pilne" in poziom or (isinstance(dni, (int, float)) and 0 <= dni <= 30):
            pilne += 1
        data = str(w.get("data") or w.get("uplywa_dnia_roboczego")
                   or w.get("uplywa_dnia") or w.get("data_uplywu") or "")
        if data and (najblizszy is None or data < najblizszy):
            najblizszy = data
    return {"liczba": len(terminy), "po_terminie": po_terminie,
            "pilne_30d": pilne, "najblizszy": najblizszy}


# ────────────────────────────────────────────────────────────────────────────
#  N1 — sonda niezawodności: realne wywołanie lex_* + ocena LEX_TRACE
# ────────────────────────────────────────────────────────────────────────────
# Frazy-sondy per zakres: realne, częste przepisy → nawigator MUSI coś zwrócić.
_SONDA_FRAZY = {
    "lex": ("art. 286 KK", "286"),
    "cywilny": ("art. 415 KC", "415"),
    "karny": ("art. 286 KK", "286"),
}
# Markery niepełnej prowenancji w wyniku lex_* (spójne z skrzynka._MARKERY_BLOK).
_SENTINEL_MARKERY = ("_brak", "_pusty", "_brak_przepisu", "_brak_orzecznictwa",
                     "BRAK_TRACE", "NOT_FOUND", "NORMA_NOT_FOUND")


def _sentinel_probe(ctx, sygnatura: str, zakres: str, narzedzia_wymagane: list,
                    katalog_sprawy) -> dict:
    """Realna sonda LEX: dla każdego wymaganego narzędzia wykonuje zapytanie przez
    ctx.lex_ze_sladem i ocenia ŚWIEŻY wpis LEX_TRACE (liczba trafień + latencja),
    nie status etapu. Rozróżnia: import lokalny padł (kontrakty_lokalne_ok=False →
    STOP) · ślad pusty/markery braku (DEGRADED) · pełny ślad z trafieniami
    (KONTYNUUJ). Zwraca kontrakt N1 §6.5."""
    import time
    fraza, numer = _SONDA_FRAZY.get((zakres or "lex").lower(), _SONDA_FRAZY["lex"])
    # ŚLAD SONDY: zawsze izolowany, NIEISTNIEJĄCY katalog "sprawy sondy". Klucz musi
    # NIE być zainicjowaną sprawą — wtedy wepnij_trace nie persystuje i nie wywołuje
    # oznacz_zapisane() (które kasuje bufor). Dzięki temu świeży WpisTrace zostaje w
    # buforze do inspekcji, a realna sprawa operatora nie jest zanieczyszczana.
    klucz_sondy = f"__sentinel__/{sygnatura or 'global'}"

    narzedzia = []
    blokady = []
    kontrakty_lokalne_ok = True

    def _wykonaj(nazwa: str):
        nav_metoda = {
            "lex_szukaj": lambda nav: nav.szukaj(fraza, "orzeczenie", 5),
            "lex_artykul": lambda nav: nav.pokaz_artykul("KK", numer),
            "lex_pakiet": lambda nav: nav.pakiet("KK", numer),
            "lex_wzmocnij": lambda nav: nav.wzmocnij("KK", numer, 5),
        }.get(nazwa, lambda nav: nav.szukaj(fraza, "orzeczenie", 5))
        # długość bufora śladu PRZED wywołaniem — różnica izoluje wpis tej sondy
        przed = len(getattr(ctx.trace_sprawy(klucz_sondy), "wpisy", []) or [])
        t0 = time.perf_counter()
        try:
            wynik = ctx.lex_ze_sladem(klucz_sondy, sygnatura or "_sentinel_", nav_metoda)
            ms = int((time.perf_counter() - t0) * 1000)
            return wynik, ms, None, przed
        except Exception as e:  # noqa: BLE001 — sonda klasyfikuje awarię, nie ukrywa
            ms = int((time.perf_counter() - t0) * 1000)
            return None, ms, e, przed

    for nazwa in narzedzia_wymagane:
        wynik, ms, blad, przed = _wykonaj(nazwa)
        if blad is not None:
            # import lokalny / baza LEX padła — twardy STOP rdzenia antyhalucynacyjnego
            kod = getattr(blad, "kod", type(blad).__name__)
            kontrakty_lokalne_ok = False
            blokady.append({"narzedzie": nazwa, "kod": kod, "opis": str(blad)[:200]})
            narzedzia.append({"nazwa": nazwa, "dostepne": False, "zrodlo": "lokalny",
                              "latencja_ms": ms, "trafienia": None})
            continue
        # świeży wpis LEX_TRACE tej sondy = dowód realnego wywołania nawigatora.
        # Bierzemy wpis dopisany PO `przed` (nie tylko [-1]) — odporne na współbieżne
        # dopisania do tego samego bufora sondy.
        wpisy = getattr(ctx.trace_sprawy(klucz_sondy), "wpisy", []) or []
        ostatni = wpisy[-1] if len(wpisy) > przed else None
        trafienia = getattr(ostatni, "liczba", None) if ostatni else None
        slad_ms = getattr(ostatni, "ms", None) if ostatni else None
        slad_jest = ostatni is not None
        pusty = _wynik_pusty(wynik)
        narzedzia.append({
            "nazwa": nazwa, "dostepne": True, "zrodlo": "lokalny",
            "latencja_ms": slad_ms if slad_ms is not None else ms,
            "trafienia": trafienia, "slad_lex": slad_jest,
        })
        if not slad_jest:
            blokady.append({"narzedzie": nazwa, "kod": "BRAK_TRACE",
                            "opis": "wywołanie bez śladu LEX — nawigator nie zapisał wpisu"})
        elif pusty or (isinstance(trafienia, int) and trafienia == 0):
            blokady.append({"narzedzie": nazwa, "kod": "LEX_PUSTY",
                            "opis": "ślad jest, ale zero trafień — baza nie pokrywa sondy"})

    # rekomendacja (probe ocenia LEX_TRACE, nie status etapu):
    if not kontrakty_lokalne_ok:
        rekomendacja = "STOP"
    elif blokady:
        rekomendacja = "DEGRADED"
    else:
        rekomendacja = "KONTYNUUJ"
    return {
        "kontrakty_lokalne_ok": kontrakty_lokalne_ok,
        "narzedzia": narzedzia,
        "rekomendacja": rekomendacja,
        "blokady": blokady,
        "zakres": zakres,
        "sonda": {"fraza": fraza, "numer": numer},
    }


def _wynik_pusty(wynik) -> bool:
    """Czy wynik lex_* sygnalizuje brak treści (markery pustki/braku prowenancji)."""
    if wynik in (None, "", [], {}):
        return True
    if isinstance(wynik, dict):
        return any(wynik.get(m) for m in _SENTINEL_MARKERY)
    if isinstance(wynik, list):
        wlasciwe = [x for x in wynik
                    if not (isinstance(x, dict) and set(x) <= {"_ostrzezenie"}
                            or isinstance(x, dict) and any(x.get(m) for m in _SENTINEL_MARKERY))]
        return not wlasciwe
    return False


# ────────────────────────────────────────────────────────────────────────────
#  N8 — czat: zapis korekty do sekcji vault pod guardem C-3
# ────────────────────────────────────────────────────────────────────────────
def _czat_wiadomosc(katalog_sprawy: str, sygnatura: str, tresc: str, typ,
                    artefakt_id, sekcja_override, dane) -> dict:
    """Obsługa wiadomości czatu A–D ze zmianą sekcji vault POD GUARDEM C-3.

    Każda wiadomość → wpis w sekcji 'czat_historia' (.danaco-index, ślad rozmowy).
    Typ B/C → korekta zapisana do sekcji docelowej (notatki_operatora / briefing),
    o ile nie należy do CZAT_SEKCJE_CHRONIONE. Typ D → wskazówka zlecenia etapu
    (wykonanie po stronie orchestratora). Typ E → odroczony do M2."""
    from rejestr import DanacoRejestr
    r = DanacoRejestr(katalog_sprawy, sygnatura)
    if not r.istnieje():
        raise DanacoError("BRAK_SPRAWY",
                          "sprawa niezainicjowana — brak .danaco-index",
                          {"katalog_sprawy": katalog_sprawy, "sygnatura": sygnatura})

    klas = _czat_klasyfikuj(tresc) if not typ else {"typ": typ, "pewnosc": "podana",
                                                    "sygnaly": []}
    if klas["typ"] not in CZAT_TYPY:
        raise DanacoError("NIEZNANY_TYP_CZATU",
                          "typ wiadomości spoza A–E",
                          {"typ": klas["typ"], "dozwolone": list(CZAT_TYPY)})
    typ_w = klas["typ"]
    blokady = []
    zapisane = []

    # 1) ślad rozmowy do czat_historia (zawsze; addytywnie do istniejącej listy)
    historia = r.odczytaj_sekcje("czat_historia")
    if not isinstance(historia, list):
        historia = []
    wpis = {"ts": _czat_ts(), "typ": typ_w, "tresc": tresc,
            "artefakt_id": artefakt_id, "sygnaly": klas.get("sygnaly")}
    historia.append(wpis)
    r.zapisz_sekcje("czat_historia", historia, etap="DanacoChat")
    zapisane.append("czat_historia")

    # 2) zmiana sekcji merytorycznej — tylko B/C, pod guardem C-3
    if typ_w in CZAT_TYP_DO_SEKCJI:
        cel_sekcja = sekcja_override or CZAT_TYP_DO_SEKCJI[typ_w]
        if cel_sekcja in CZAT_SEKCJE_CHRONIONE:
            blokady.append({"sekcja": cel_sekcja, "kod": "SEKCJA_CHRONIONA",
                            "opis": "guard C-3: sekcja chroniona przed zmianą z czatu"})
        elif dane in (None, {}) and not tresc.strip():
            blokady.append({"sekcja": cel_sekcja, "kod": "BRAK_TRESCI_KOREKTY",
                            "opis": "korekta bez danych ani treści — nic do zapisania"})
        else:
            biezaca = r.odczytaj_sekcje(cel_sekcja)
            korekta = _scal_korekte(biezaca, dane, tresc, typ_w, artefakt_id)
            r.zapisz_sekcje(cel_sekcja, korekta, etap="DanacoChat")
            zapisane.append(cel_sekcja)

    # 3) typ D — wskazówka zlecenia (orchestrator wykonuje), brak mutacji sekcji
    wskazowka = None
    if typ_w == "zlecenie_etapu":
        wskazowka = ("zlecenie etapu rozpoznane — uruchom przez most "
                     "(_mcp_inbox preset 'etap'/'pismo'/'analiza'); czat nie wykonuje "
                     "etapu, jedynie rejestruje intencję")
    if typ_w == "zgloszenie_zastrzezen":
        wskazowka = ("reanaliza zakresowa (Typ E) odroczona do M2 — guard C-3 i "
                     "licznik ZAWRÓĆ; M1 rejestruje zastrzeżenie w czat_historia")

    r.dopisz_log("CZAT_WIADOMOSC", etap="DanacoChat",
                 szczegoly={"typ": typ_w, "zapisane": zapisane,
                            "blokady": [b["kod"] for b in blokady]})
    return {
        "ok": True,
        "typ": typ_w,
        "pewnosc": klas.get("pewnosc"),
        "zapisane_sekcje": zapisane,
        "blokady": blokady,
        "wskazowka": wskazowka,
        "obslugiwany_w_M1": typ_w != "zgloszenie_zastrzezen",
        "wpis_czatu": wpis,
    }


def _czat_ts() -> str:
    from datetime import datetime, timezone
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def _scal_korekte(biezaca, dane, tresc: str, typ: str, artefakt_id) -> dict:
    """Scala korektę operatora z bieżącą zawartością sekcji (addytywnie).

    Korekta B (dane) i C (artefakt) lądują jako struktura {korekty:[...]} — nigdy
    nie kasuje istniejących danych, dokłada wpis korekty z metką czasu/typu.
    artefakt_id (Tryb 3 — czat per artefakt) nosi desygnat poprawianego artefaktu."""
    if isinstance(biezaca, dict):
        baza = dict(biezaca)
    else:
        baza = {"poprzednia_wartosc": biezaca} if biezaca not in (None, "") else {}
    korekty = list(baza.get("korekty") or [])
    korekty.append({
        "ts": _czat_ts(), "typ": typ, "tresc": tresc,
        "dane": dane or None, "artefakt_id": artefakt_id,
    })
    baza["korekty"] = korekty
    return baza


# ════════════════════════════════════════════════════════════════════════════
#  M2 — narzędzia portfelowe i reanaliza (MASTER §5 N4/N5/NP, §6.4 C-3)
# ════════════════════════════════════════════════════════════════════════════
# Wszystkie poniższe funkcje logiczne są CZYSTE / lokalne (bez sieci, bez modeli
# LLM): heurystyki + projekcje danych vault/terminów. Klasyfikacja pism opiera się
# na wzorcach słów kluczowych — deterministycznie, jak router czatu N8.

# ────────────────────────────────────────────────────────────────────────────
#  N4 — Danaco Korespondencja: analiza pisma przychodzącego (heurystyczna)
# ────────────────────────────────────────────────────────────────────────────
# Wzorce typu pisma (priorytet od najbardziej swoistego). Pierwsze trafienie
# ustala typ; brak trafienia → 'nieznane' (nigdy pusto — MASTER §4.4).
_PISMO_TYPY = (
    ("zobowiazanie_sadu", ("zobowiązuje", "zobowiazuje", "wzywa się", "wzywa sie",
                            "pod rygorem", "w terminie", "zarządzenie", "zarzadzenie")),
    ("wezwanie_do_uzupelnienia", ("braki formalne", "uzupełnienia braków",
                                  "uzupelnienia brakow", "nieopłacon", "nieoplacon",
                                  "uzupełnić", "uzupelnic")),
    ("odpowiedz_na_pozew", ("odpowiedź na pozew", "odpowiedz na pozew",
                            "wnoszę o oddalenie", "wnosze o oddalenie")),
    ("apelacja", ("apelacj", "zaskarżam wyrok", "zaskarzam wyrok")),
    ("zazalenie", ("zażalenie", "zazalenie")),
    ("sprzeciw", ("sprzeciw od", "wnoszę sprzeciw", "wnosze sprzeciw")),
    ("nakaz_zaplaty", ("nakaz zapłaty", "nakaz zaplaty")),
    ("wyrok", ("wyrok", "w imieniu rzeczypospolitej")),
    ("postanowienie", ("postanowienie", "postanawia")),
    ("pismo_przeciwnika", ("pełnomocnik powoda", "pelnomocnik powoda",
                           "pełnomocnik pozwanego", "pelnomocnik pozwanego",
                           "strona przeciwna")),
    ("zawiadomienie", ("zawiadomienie", "zawiadamia się", "zawiadamia sie")),
)
# Wzorce zadań nałożonych na adresata (czasowniki dyspozycji sądu/organu).
_PISMO_ZADANIA = (
    ("zlozyc_pismo_przygotowawcze", ("pismo przygotowawcze", "pisma przygotowawcz",
                                     "ustosunkowa", "złożenia pisma", "zlozenia pisma")),
    ("uzupelnic_braki", ("uzupełni", "uzupelni", "braki formalne")),
    ("uiscic_oplate", ("opłat", "oplat", "uiści", "uisci")),
    ("przedlozyc_dokumenty", ("przedłoż", "przedloz", "złożyć dokument",
                              "zlozyc dokument", "dołączyć", "dolaczyc")),
    ("stawic_sie", ("stawić się", "stawic sie", "stawiennictw")),
    ("wskazac_dowody", ("wskazać dowod", "wskazac dowod", "naprowadzić dowod",
                        "naprowadzic dowod")),
    ("zajac_stanowisko", ("zająć stanowisko", "zajac stanowisko", "ustosunkować",
                          "ustosunkowac")),
)
# Wzorce zarzutów strony przeciwnej (sygnały merytoryczne do kontrargumentacji).
_PISMO_ZARZUTY = (
    ("przedawnienie", ("przedawni",)),
    ("brak_legitymacji", ("legitymacj", "nie jest uprawnion")),
    ("niewlasciwosc", ("niewłaściwość", "niewlasciwosc", "niewłaściwy sąd",
                       "niewlasciwy sad")),
    ("zaprzeczenie_roszczenia", ("zaprzecza", "kwestionuje", "bezzasadn",
                                 "nie uznaje")),
    ("potracenie", ("potrąceni", "potraceni", "zarzut potrącenia")),
    ("zarzut_spelnienia", ("spełni świadczeni", "spelni swiadczeni", "zapłacon",
                           "zaplacon", "wygaśnięci", "wygasniec")),
    ("naduzycie_prawa", ("nadużyci", "naduzyci", "art. 5 kc", "zasad współżycia",
                         "zasad wspolzycia")),
)
# Wzorce wyrażeń terminowych w treści pisma (sygnał terminu do magistrali N2).
_PISMO_TERMINY_FRAZY = ("w terminie", "w ciągu", "w ciagu", "nie później niż",
                        "nie pozniej niz", "do dnia", "pod rygorem", "termin",
                        "dni od", "tygodni od")
# Liczebniki słowne → liczba (do wykrycia „w terminie czternastu dni").
_LICZEBNIKI = {
    "trzech": 3, "siedmiu": 7, "czternastu": 14, "dwudziestu": 20,
    "dwudziestu jeden": 21, "trzydziestu": 30, "siedem": 7, "czternaście": 14,
    "czternascie": 14, "trzydzieści": 30, "trzydziesci": 30,
}


def _pismo_wykryj(wzorce, tekst: str) -> list:
    """Zwraca etykiety wzorców trafionych w tekście (kolejność priorytetu źródła)."""
    traf = []
    for etykieta, frazy in wzorce:
        if any(f in tekst for f in frazy):
            traf.append(etykieta)
    return traf


def _pismo_terminy(tekst: str) -> list:
    """Wykrywa wzmianki terminowe w treści: dla każdej frazy próbuje wyłuskać liczbę
    dni (cyfra przed 'dni'/'dzień' albo liczebnik słowny). Zwraca listę wzmianek
    {fraza, termin_dni?, kontekst} — nie liczy daty upływu (to magistrala N2)."""
    import re
    wykryte = []
    widziane = set()
    for fraza in _PISMO_TERMINY_FRAZY:
        idx = tekst.find(fraza)
        if idx < 0 or fraza in widziane:
            continue
        widziane.add(fraza)
        # okno kontekstu wokół frazy (do wyłuskania liczby dni)
        okno = tekst[max(0, idx - 10): idx + 60]
        termin_dni = None
        m = re.search(r"(\d{1,3})\s*(dni|dzień|dzien|tygodni)", okno)
        if m:
            n = int(m.group(1))
            termin_dni = n * 7 if m.group(2).startswith("tygodni") else n
        else:
            for slowo, wart in _LICZEBNIKI.items():
                if slowo in okno:
                    termin_dni = wart
                    break
        wykryte.append({"fraza": fraza, "termin_dni": termin_dni,
                        "kontekst": okno.strip()})
    return wykryte


def _pismo_propozycja(typ_pisma: str, zadania: list, zarzuty: list) -> dict:
    """Składa szkielet proponowanej odpowiedzi (BEZ merytoryki — desygnat działania
    dla operatora/orchestratora). Mapuje typ pisma na profil reakcji i wylicza punkty
    do adresowania (zadania + zarzuty). Nigdy nie redaguje treści — to robi Redakcja."""
    profil = {
        "odpowiedz_na_pozew": "odpowiedz_na_pozew",
        "apelacja": "odpowiedz_na_apelacje",
        "zazalenie": "odpowiedz_na_zazalenie",
        "sprzeciw": "kontynuacja_po_sprzeciwie",
        "wezwanie_do_uzupelnienia": "uzupelnienie_brakow",
        "zobowiazanie_sadu": "pismo_przygotowawcze",
        "pismo_przeciwnika": "replika",
        "nakaz_zaplaty": "sprzeciw_lub_zarzuty",
    }.get(typ_pisma, "pismo_przygotowawcze")
    punkty = []
    for z in zadania:
        punkty.append({"rodzaj": "zadanie", "co": z})
    for z in zarzuty:
        punkty.append({"rodzaj": "kontra_zarzut", "co": z,
                       "wskazowka": "rozważ contra_szkielet / etap kontry"})
    return {
        "profil_reakcji": profil,
        "punkty_do_adresowania": punkty,
        "uwaga": ("szkielet kierunkowy — treść redaguje DanacoRedakcja; zarzuty "
                  "przeciwnika rozbij modułem contra; terminy zarejestruj w N2"),
    }


def _pisma_in_analiza(sciezka_pdf: str, tresc: str) -> dict:
    """N4 Danaco Korespondencja: analiza pisma przychodzącego. Źródłem jest `tresc`
    (tekst) albo `sciezka_pdf` (ekstrakcja tekstu, jeśli dostępny czytnik PDF).
    Czysto heurystyczna klasyfikacja — zwraca {typ_pisma, zadania, zarzuty,
    terminy_wykryte, proponowana_odpowiedz, zrodlo}. Nigdy nie pusto."""
    surowy = tresc or ""
    zrodlo = "tresc"
    blad_ekstrakcji = None
    if not surowy.strip() and sciezka_pdf:
        surowy, zrodlo, blad_ekstrakcji = _pismo_ekstrahuj_pdf(sciezka_pdf)
    if not surowy.strip():
        return {
            "_brak": True,
            "powod": ("brak treści do analizy — podaj `tresc` albo `sciezka_pdf` "
                      "z czytelnym tekstem"),
            "blad_ekstrakcji": blad_ekstrakcji,
            "typ_pisma": "nieznane", "zadania": [], "zarzuty": [],
            "terminy_wykryte": [], "proponowana_odpowiedz": None, "zrodlo": zrodlo,
        }
    t = surowy.lower()
    typy_traf = _pismo_wykryj(_PISMO_TYPY, t)
    typ_pisma = typy_traf[0] if typy_traf else "nieznane"
    zadania = _pismo_wykryj(_PISMO_ZADANIA, t)
    zarzuty = _pismo_wykryj(_PISMO_ZARZUTY, t)
    terminy = _pismo_terminy(t)
    return {
        "typ_pisma": typ_pisma,
        "typy_kandydujace": typy_traf,
        "zadania": zadania,
        "zarzuty": zarzuty,
        "terminy_wykryte": terminy,
        "proponowana_odpowiedz": _pismo_propozycja(typ_pisma, zadania, zarzuty),
        "zrodlo": zrodlo,
        "dlugosc_znakow": len(surowy),
        "blad_ekstrakcji": blad_ekstrakcji,
    }


def _pismo_ekstrahuj_pdf(sciezka_pdf: str):
    """Próba ekstrakcji tekstu z PDF (pypdf/PyPDF2, jeśli zainstalowane). Zwraca
    (tekst, zrodlo, blad). Brak biblioteki / błąd → ('', 'sciezka_pdf', kod)."""
    from pathlib import Path
    p = Path(sciezka_pdf)
    if not p.exists():
        return "", "sciezka_pdf", "PLIK_NIE_ISTNIEJE"
    czytnik = None
    try:
        from pypdf import PdfReader as czytnik  # type: ignore
    except Exception:
        try:
            from PyPDF2 import PdfReader as czytnik  # type: ignore
        except Exception:
            czytnik = None
    if czytnik is None:
        return "", "sciezka_pdf", "BRAK_CZYTNIKA_PDF"
    try:
        reader = czytnik(str(p))
        tekst = "\n".join((strona.extract_text() or "") for strona in reader.pages)
        return tekst, "sciezka_pdf", None
    except Exception as e:  # noqa: BLE001
        return "", "sciezka_pdf", f"BLAD_EKSTRAKCJI:{type(e).__name__}"


# ────────────────────────────────────────────────────────────────────────────
#  NP-1 — Danaco Watch: wykrywanie stagnacji (bez terminu i bez czynności > N dni)
# ────────────────────────────────────────────────────────────────────────────
def _dni_od(iso_ts: str, dzis) -> "int | None":
    """Liczba dni od znacznika ISO (`zaktualizowano`) do `dzis` (date). None gdy brak
    znacznika / nieparsowalny. Tolerancyjny parser (bierze prefiks daty YYYY-MM-DD)."""
    from datetime import date
    if not iso_ts or not isinstance(iso_ts, str):
        return None
    try:
        rok, mies, dzien = iso_ts[:10].split("-")
        d = date(int(rok), int(mies), int(dzien))
    except Exception:
        return None
    return (dzis - d).days


def _stagnacja_wykryj(cases: list, mapa_terminow: dict, prog_dni: int, dzis) -> dict:
    """NP-1: ze zbioru rekordów vault.cases[] wykrywa sprawy w stagnacji — BEZ
    biegnącego terminu (brak najbliższego terminu w `mapa_terminow[folder]`) ORAZ
    bez czynności od > prog_dni (wg `zaktualizowano`). Czysta funkcja (testowalna):
    `mapa_terminow` to {folder: najblizszy_node|None} z terminy_portfel. Zwraca
    {prog_dni, stagnujace:[{sygnatura, folder, dni_bez_czynnosci, etap}], liczba}."""
    stagn = []
    for c in cases or []:
        if not isinstance(c, dict):
            continue
        folder = c.get("folder")
        najbl = mapa_terminow.get(folder) if folder else None
        if najbl:  # ma biegnący termin → nie jest w stagnacji
            continue
        dni = _dni_od(c.get("zaktualizowano"), dzis)
        # brak czynności > prog_dni; brak znacznika traktujemy jako kandydata
        # (nigdy nie aktualizowana sprawa też wymaga uwagi)
        if dni is None or dni > prog_dni:
            stagn.append({
                "sygnatura": c.get("sygnatura"),
                "folder": folder,
                "dni_bez_czynnosci": dni,
                "etap": (c.get("meta") or {}).get("etap_biezacy") or c.get("etap"),
                "powod": "nigdy nie aktualizowana" if dni is None
                         else f"brak czynności od {dni} dni i brak terminu",
            })
    stagn.sort(key=lambda s: (s["dni_bez_czynnosci"] is not None,
                              -(s["dni_bez_czynnosci"] or 0)))
    return {"prog_dni": prog_dni, "stagnujace": stagn, "liczba": len(stagn)}


# ────────────────────────────────────────────────────────────────────────────
#  N5 — Danaco Wokanda: agregacja portfela spraw sort. po dni_pozostalo
# ────────────────────────────────────────────────────────────────────────────
def _wokanda_strony(c: dict) -> str:
    """Czytelny opis stron z metadanych banera vault (klient vs strona_przeciw)."""
    klient = (c.get("klient") or "").strip()
    przeciw = (c.get("strona_przeciw") or "").strip()
    if klient and przeciw:
        return f"{klient} ⟷ {przeciw}"
    return klient or przeciw or "—"


def _wokanda_swiatlo(dni) -> str:
    """Światło wokandy z dni do najbliższego terminu (kontrakt świateł pulpitu/N2):
    czerwony (po terminie / <=7 dni), zolty (<=30 dni), zielony (dalej), szary (brak)."""
    if dni is None:
        return "szary"
    if dni < 0 or dni <= 7:
        return "czerwony"
    if dni <= 30:
        return "zolty"
    return "zielony"


def _wokanda_projekcja(cases: list, portfel: dict, horyzont_dni: int,
                       prog_stagnacji: int, dzis) -> dict:
    """N5: składa wiersze wokandy z vault.cases[] (strony/etap/meta) + terminy_portfel
    (najbliższy termin, dni_pozostalo). Filtruje do horyzontu (sprawy z terminem w
    <= horyzont_dni LUB w stagnacji — żeby zaniedbane nie wypadły z widoku). Sort
    rosnąco po dni_pozostalo (stagnacja / brak terminu na końcu). Czysta funkcja."""
    # mapa folder → najblizszy node terminu (z portfela magistrali)
    mapa = {}
    for s in (portfel.get("sprawy") or []):
        folder = s.get("katalog")
        # portfel klucz po katalogu bezwzględnym — bierzemy nazwę liścia jako folder
        nazwa = folder.rsplit("/", 1)[-1].rsplit("\\", 1)[-1] if folder else None
        mapa_klucz = nazwa or s.get("sygnatura")
        mapa[mapa_klucz] = {"najblizszy": s.get("najblizszy"),
                            "liczba_alertow": s.get("liczba_alertow", 0),
                            "sygnatura": s.get("sygnatura")}
    # mapa terminów po folderze vault (dla stagnacji): najblizszy node lub None
    mapa_term_folder = {}
    for c in cases or []:
        if isinstance(c, dict) and c.get("folder"):
            wpis = mapa.get(c["folder"]) or _wokanda_dopasuj(mapa, c)
            mapa_term_folder[c["folder"]] = (wpis or {}).get("najblizszy")
    stagn = _stagnacja_wykryj(cases, mapa_term_folder, prog_stagnacji, dzis)
    stagn_foldery = {s["folder"] for s in stagn["stagnujace"]}

    wiersze = []
    for c in cases or []:
        if not isinstance(c, dict):
            continue
        folder = c.get("folder")
        wpis = mapa.get(folder) if folder else None
        if wpis is None:
            wpis = _wokanda_dopasuj(mapa, c)
        najbl = (wpis or {}).get("najblizszy")
        dni = najbl.get("dni_pozostalo") if isinstance(najbl, dict) else None
        w_stagnacji = folder in stagn_foldery
        # filtr horyzontu: pokaż gdy termin w horyzoncie LUB sprawa w stagnacji
        if dni is not None and dni > horyzont_dni and not w_stagnacji:
            continue
        wiersze.append({
            "sygnatura": c.get("sygnatura"),
            "folder": folder,
            "strony": _wokanda_strony(c),
            "etap": (c.get("meta") or {}).get("etap_biezacy") or c.get("etap"),
            "najblizszy_termin": (najbl.get("data_uplywu")
                                  if isinstance(najbl, dict) else None),
            "termin_nazwa": (najbl.get("nazwa")
                             if isinstance(najbl, dict) else None),
            "dni_pozostalo": dni,
            "swiatlo": _wokanda_swiatlo(dni),
            "stagnacja": w_stagnacji,
        })
    # sort rosnąco po dni_pozostalo; brak terminu (None) na koniec
    wiersze.sort(key=lambda w: (w["dni_pozostalo"] is None,
                                w["dni_pozostalo"] if w["dni_pozostalo"] is not None
                                else 0))
    return {
        "horyzont_dni": horyzont_dni,
        "liczba": len(wiersze),
        "sprawy": wiersze,
        "stagnacja": stagn,
    }


def _wokanda_dopasuj(mapa: dict, c: dict) -> "dict | None":
    """Awaryjne dopasowanie rekordu vault do wpisu portfela po sygnaturze, gdy klucz
    folderowy się nie zgadza (rozjazd nazw katalogu HUB↔silnik)."""
    sygn = c.get("sygnatura")
    if not sygn:
        return None
    for w in mapa.values():
        if w.get("sygnatura") == sygn:
            return w
    return None


# ────────────────────────────────────────────────────────────────────────────
#  N8 Typ E — reanaliza zakresowa pod guardem C-3 (MASTER §6.4)
# ────────────────────────────────────────────────────────────────────────────
# Sekcje CHRONIONE przed reanalizą (GUARD_SEKCJI, C-3): dane twarde i ewidencyjne.
# Rozszerzenie CZAT_SEKCJE_CHRONIONE o 'ewidencja'/'meta' jawnie wg §6.4.
REANALIZA_SEKCJE_CHRONIONE = ("terminy", "ewidencja", "akta", "meta", "chronologia")
# Sekcje PISALNE w reanalizie zakresowej (C-3): briefing i ryzyko (strategia).
REANALIZA_SEKCJE_PISALNE = ("briefing", "ryzyko")
# Mapa scope → domyślne komponenty reanalizowane (MASTER §6.4 przykład: strategia).
REANALIZA_SCOPE_KOMPONENTY = {
    "strategia": ["danaco-contra", "danaco-trigger", "danaco-sedzia"],
    "ryzyko": ["danaco-prognoza", "danaco-subsumpcja"],
    "briefing": ["danaco-subsumpcja", "danaco-contra"],
}


def _czat_reanalizuj(katalog_sprawy: str, sygnatura: str, scope: str,
                     komponenty: list, sekcje_docelowe: list) -> dict:
    """N8 Typ E (MASTER §6.4 C-3): reanaliza WĄSKIEGO zakresu pod guardem sekcji.

    Nie wykonuje samej analizy komponentów (to orchestrator/moduł zbiorczy C-1) —
    realizuje KONTRAKT GUARDA: rozdziela żądane sekcje na chronione (→ ok:false,
    GUARD_SEKCJI) i pisalne (briefing/ryzyko → dozwolone do zapisu), prowadzi
    OSOBNY licznik ZAWRÓĆ (nie miesza się z licznikiem pełnego pipeline — §3.6),
    a zmianę briefing.wiodaca_linia oznacza checkpointem WIODACA_LINIA do
    zatwierdzenia przez operatora. Zwraca raport C-3 z decyzją."""
    from rejestr import DanacoRejestr
    r = DanacoRejestr(katalog_sprawy, sygnatura)
    if not r.istnieje():
        raise DanacoError("BRAK_SPRAWY",
                          "sprawa niezainicjowana — brak rejestru .danaco-index",
                          {"katalog_sprawy": katalog_sprawy, "sygnatura": sygnatura})

    # sekcje docelowe: jawnie podane albo wyprowadzone ze scope (strategia→briefing+ryzyko)
    cele = [s for s in (sekcje_docelowe or []) if s] or list(REANALIZA_SEKCJE_PISALNE)
    komp = [str(k) for k in (komponenty or []) if str(k).strip()] \
        or REANALIZA_SCOPE_KOMPONENTY.get(scope, [])

    chronione = []
    pisalne = []
    for sek in cele:
        if sek in REANALIZA_SEKCJE_CHRONIONE:
            chronione.append(sek)
        elif sek in REANALIZA_SEKCJE_PISALNE:
            pisalne.append(sek)
        else:
            # sekcja spoza obu list — nie ruszamy (bezpiecznie, traktuj jak chronioną)
            chronione.append(sek)

    # OSOBNY licznik ZAWRÓĆ reanalizy — w sekcji 'reanaliza_stan' (.danaco-index),
    # NIE w liczniku pełnego pipeline (inaczej 3. korekta operatora dałaby fałszywe
    # „3× ZAWRÓĆ" — KANON C-3).
    stan = r.odczytaj_sekcje("reanaliza_stan")
    if not isinstance(stan, dict):
        stan = {"licznik_zawroc": 0, "historia": []}
    stan["licznik_zawroc"] = int(stan.get("licznik_zawroc") or 0) + 1

    # GUARD: jeśli ŻADNA sekcja nie jest pisalna → ok:false (reanaliza nic nie zmieni)
    if not pisalne:
        stan["historia"] = list(stan.get("historia") or []) + [{
            "ts": _czat_ts(), "scope": scope, "decyzja": "GUARD_SEKCJI",
            "chronione": chronione, "komponenty": komp}]
        r.zapisz_sekcje("reanaliza_stan", stan, etap="DanacoChat")
        r.dopisz_log("CZAT_REANALIZA_GUARD", etap="DanacoChat",
                     szczegoly={"scope": scope, "chronione": chronione,
                                "licznik_zawroc": stan["licznik_zawroc"]})
        return {
            "ok": False,
            "kod": "GUARD_SEKCJI",
            "scope": scope,
            "sekcje_chronione": chronione,
            "sekcje_pisalne_zapisane": [],
            "komponenty_zakres": komp,
            "licznik_zawroc": stan["licznik_zawroc"],
            "checkpoint": None,
            "uwaga": ("reanaliza dotyczy wyłącznie sekcji chronionych — żaden zapis "
                      "nie jest dozwolony (GUARD_SEKCJI, C-3)"),
        }

    # Zapis: do każdej pisalnej sekcji dokładamy znacznik „do_reanalizy" (addytywnie —
    # samo wyliczenie nowej treści należy do komponentów C-1; tu znaczymy żądanie i
    # nie nadpisujemy danych). To utrzymuje rozdział: guard tu, merytoryka w module.
    zapisane = []
    checkpoint = None
    for sek in pisalne:
        biezaca = r.odczytaj_sekcje(sek)
        nowa = dict(biezaca) if isinstance(biezaca, dict) else (
            {"poprzednia_wartosc": biezaca} if biezaca not in (None, "") else {})
        zlecenia = list(nowa.get("reanaliza_zlecenia") or [])
        zlecenia.append({"ts": _czat_ts(), "scope": scope, "komponenty": komp})
        nowa["reanaliza_zlecenia"] = zlecenia
        # checkpoint WIODACA_LINIA: zmiana briefing.wiodaca_linia wymaga zatwierdzenia
        if sek == "briefing":
            nowa["wiodaca_linia_status"] = "DO_ZATWIERDZENIA"
            checkpoint = "WIODACA_LINIA"
        r.zapisz_sekcje(sek, nowa, etap="DanacoChat")
        zapisane.append(sek)

    stan["historia"] = list(stan.get("historia") or []) + [{
        "ts": _czat_ts(), "scope": scope, "decyzja": "ZAPIS",
        "pisalne": zapisane, "chronione": chronione, "komponenty": komp,
        "checkpoint": checkpoint}]
    r.zapisz_sekcje("reanaliza_stan", stan, etap="DanacoChat")
    r.dopisz_log("CZAT_REANALIZA", etap="DanacoChat",
                 szczegoly={"scope": scope, "zapisane": zapisane,
                            "chronione": chronione, "checkpoint": checkpoint,
                            "licznik_zawroc": stan["licznik_zawroc"]})
    return {
        "ok": True,
        "scope": scope,
        "sekcje_pisalne_zapisane": zapisane,
        "sekcje_chronione": chronione,
        "komponenty_zakres": komp,
        "licznik_zawroc": stan["licznik_zawroc"],
        "checkpoint": checkpoint,
        "uwaga": ("zarejestrowano żądanie reanalizy zakresowej (znacznik w sekcjach "
                  "pisalnych); wykonanie analizy komponentów należy do orchestratora "
                  "(kontrakt C-1). Sekcje chronione nietknięte (GUARD_SEKCJI)."
                  + (" Zmiana wiodącej linii wymaga zatwierdzenia operatora "
                     "(checkpoint WIODACA_LINIA)." if checkpoint else "")),
    }


def register(mcp, ctx) -> None:
    def narz(**kw):
        return narzedzie(mcp, ctx, **kw)

    # ══ DanacoStyl — linter jezyka eksperckiego pisma ══
    @narz(tryb="RO")
    def styl_waliduj(tekst: str) -> dict:
        """DanacoStyl: skan zakazanych formul (hedging, introduktorzy, puste konkluzje).
        Zwraca {liczba, blok, ostrz, styl, naruszenia[{severity,fraza,zamiennik,kod}]}.
        Zrodlo: zwroty_i_wzorce.json / styl_ekspercki_danaco.md."""
        from danaco_styl import styl_api
        return styl_api.waliduj(tekst)

    @narz(tryb="RO")
    def styl_diagnozuj(tekst: str, rygor: str = "rygor") -> dict:
        """DanacoStyl: pelna diagnostyka jezykowa wg rygoru (liberalny/rygor/sciezka_sn).
        Metryki: hedging, introductores_fortes, gestosc_formul, mosty_argumentacyjne,
        srednia_skala_sily_zarzutu, teza_w_petitum, status (PASS/FAIL) + naruszenia."""
        from danaco_styl import styl_api
        return styl_api.diagnozuj(tekst, rygor)

    @narz(tryb="RO")
    def styl_most_argumentacyjny(akapit: str) -> dict:
        """DanacoStyl: walidacja mostu argumentacyjnego akapitu
        (teza-norma-autorytet-skutek). Zwraca ok + brakujace_elementy + opis."""
        from danaco_styl import styl_api
        return styl_api.most(akapit)

    # ══ Moduly analityczne — kalkulatory i szkielety (czyste, bez stanu sprawy) ══
    @narz(tryb="RO")
    def koszty_oplata_cywilna(wartosc_pln: float, rodzaj: str = "pozew") -> dict:
        """DanacoKoszty: oplata stosunkowa cywilna (KSC). rodzaj: pozew/apelacja/kasacja/zazalenie."""
        from danaco_koszty import koszty
        return koszty.oblicz_oplate_cywilna(wartosc_pln, rodzaj)

    @narz(tryb="RO")
    def egzekucja_oplata_komornicza(kwota_egzekwowana: float,
                                    egzekucja_z_nieruchomosci: bool = False) -> dict:
        """DanacoEgzekucja: szacunek oplaty komorniczej (art. 27 u.k.k.)."""
        from danaco_egzekucja import egzekucja
        return egzekucja.oblicz_oplate_komornicza(kwota_egzekwowana, egzekucja_z_nieruchomosci)

    @narz(tryb="RO")
    def proc_wlasciwosc_rzeczowa(rezim: str, profil: str, wartosc_przedmiotu: float | None = None,
                                 typ_czynu: str | None = None, typ_sprawy: str | None = None) -> dict:
        """DanacoProc: szczebel sadu wlasciwego rzeczowo (SR/SO/SA/...) wg rezimu i wartosci."""
        from danaco_proc import proc
        return proc.ustal_wlasciwosc_rzeczowa(rezim, profil, wartosc_przedmiotu, typ_czynu, typ_sprawy)

    @narz(tryb="RO")
    def strategia_kosztorys(rezim: str, profil: str, wartosc_przedmiotu: float | None = None,
                            instancje: int = 1, biegli: int = 0, swiadkowie: int = 0) -> dict:
        """DanacoStrategia: szacunkowy kosztorys postepowania (oplaty, biegli, swiadkowie)."""
        from danaco_strategia import strategia
        return strategia.oblicz_kosztorys(rezim, profil, wartosc_przedmiotu, instancje, biegli, swiadkowie)

    @narz(tryb="RO")
    def contra_szkielet(subsumpcja: dict, ile: int = 2) -> list:
        """DanacoContra: szkielet >=N kontrargumentow dla danej subsumpcji (do wypelnienia)."""
        from danaco_contra import contra
        return contra.szkielet_kontrargumentow(subsumpcja, ile)

    # ══ DanacoTerminy — magistrala terminow: feed danych portfela (F3) ══
    #    Wizualny kokpit portfela renderuje aplikacja-host danacoHUB z tego feedu
    #    (terminy_portfel/terminy_skanuj); plugin dostarcza dane, nie widok.
    @narz(tryb="RW")
    def terminy_zarejestruj(katalog_sprawy: str, sygnatura: str, termin: dict,
                            watek: str = "") -> dict:
        """Dopisuje termin do sprawy (.danaco-index, sekcja 'terminy') i znaczy slad w logu.
        termin: {nazwa, profil, rezim, data_zdarzenia, termin_dni, podstawa} lub {..., data_uplywu}.
        Zwraca wezel czasu (data upływu, dni pozostale, poziom alertu)."""
        from danaco_terminy import magistrala as M
        return M.zarejestruj_termin(katalog_sprawy, sygnatura, termin, watek=watek or None)

    @narz(tryb="RO")
    def terminy_skanuj(katalog_sprawy: str, sygnatura: str, dzis: str = "") -> dict:
        """Skanuje terminy jednej sprawy wzgledem daty biezacej: posortowane wezly czasu,
        alerty (<=30 dni / po terminie) i najblizszy termin. dzis: override ISO (opcjonalny)."""
        from danaco_terminy import magistrala as M
        return M.skanuj_sprawe(katalog_sprawy, sygnatura, dzis or None)

    @narz(tryb="RO")
    def terminy_portfel(katalog_portfela: str, dzis: str = "") -> dict:
        """Skanuje wszystkie sprawy portfela i agreguje alerty terminowe posortowane wg pilnosci.
        Zwraca gotowy do odczytu JSON (dla aplikacji DanacoHub): konkretne daty i dni pozostale,
        nie deklaracje. Autonomiczne pilnowanie czasu — prezentacja po stronie aplikacji."""
        from danaco_terminy import magistrala as M
        return M.skanuj_portfel(katalog_portfela, dzis or None)

    # ══ Danaco Calendar (N2) — magistrala doręczeń i kaskad terminów (F1) ══
    #    Nadbudowa nad magistralą: doręczenie → biegnący termin (art. 165 § 1 KPC +
    #    dni wolne) + proponowana kaskada czynności następczych (alert NIEBLOKUJĄCY, C-2).
    @narz(tryb="RW")
    def terminy_manager_rejestruj_doreczenie(katalog_sprawy: str, sygnatura: str,
                                             doreczenie: dict, watek: str = "") -> dict:
        """Danaco Calendar: rejestruje doręczenie jako biegnący termin i proponuje kaskadę
        czynności następczych. doreczenie: {data_doreczenia, typ_dokumentu, rezim, kanal?,
        termin_dni_bieg?}. typ_dokumentu ∈ pozew|nakaz_zaplaty|wyrok_z_uzasadnieniem|
        postanowienie|decyzja|decyzja_sko. Termin liczony realnie (art. 165 § 1 KPC + dni
        wolne). Zwraca {ok, zarejestrowano, termin_id, data_uplywu, dni_pozostalo, poziom,
        regula, kaskada_zaproponowana[]}."""
        from danaco_terminy import manager as N2
        return N2.rejestruj_doreczenie(katalog_sprawy, sygnatura, doreczenie, watek=watek or None)

    @narz(tryb="RO")
    def terminy_manager_kaskada(typ_dokumentu: str, rezim: str, data_doreczenia: str = "") -> dict:
        """Danaco Calendar: proponuje czynności następcze po doręczeniu (BEZ zapisu). Gdy
        podano data_doreczenia, dolicza realne daty upływu (magistrala). Nieznany typ/reżim → []."""
        from danaco_terminy import manager as N2
        return {"kaskada": N2.kaskada(typ_dokumentu, rezim, data_doreczenia or None)}

    @narz(tryb="RO")
    def terminy_manager_stagnacja(katalog_portfela: str, prog_dni: int = 30, dzis: str = "") -> dict:
        """Danaco Calendar / Danaco Watch (NP-1): sprawy w stagnacji (bez biegnącego terminu) —
        kandydaci do czynności. Zwraca {prog_dni, stagnujace[], liczba}."""
        from danaco_terminy import manager as N2
        return N2.stagnacja(katalog_portfela, prog_dni, dzis or None)

    # ══ DanacoPetlaWynikow — sprzezenie zwrotne na wynikach (F4) ══
    #    Kompetencja Prognosty: rejestr rozstrzygniec zamknietych spraw -> kalibracja szans.
    @narz(tryb="RW")
    def wynik_zapisz(katalog_sprawy: str, sygnatura: str, rozstrzygniecie: dict) -> dict:
        """Zapisuje rozstrzygniecie zamknietej sprawy do .danaco-index (sekcja 'rozstrzygniecia')
        i znaczy slad w logu (ROZSTRZYGNIECIE_ZAPISANE). Waliduje przed zapisem — wymaga
        rozpoznawalnego `wynik` (uwzglednione/czesciowo/oddalone/umorzone/odrzucone) oraz
        `linia_decydujaca`. rozstrzygniecie: {wynik, zakres_procent?, kwota_zasadzona?,
        linia_decydujaca, profil?, rezim?, instancja?, sygnatura_orzeczenia?, data?, uwagi?}."""
        from danaco_strategia import wyniki as W
        return W.zapisz_rozstrzygniecie(katalog_sprawy, sygnatura, rozstrzygniecie)

    @narz(tryb="RO")
    def wynik_rozstrzygniecia(katalog_sprawy: str, sygnatura: str) -> dict:
        """Lista rozstrzygniec zapisanych dla sprawy (wynik per instancja) z wartoscia wygranej."""
        from danaco_strategia import wyniki as W
        lista = W.odczytaj_rozstrzygniecia(katalog_sprawy, sygnatura)
        return {"sygnatura": sygnatura, "liczba": len(lista), "rozstrzygniecia": lista}

    @narz(tryb="RO")
    def wynik_kalibracja(katalog_portfela: str, profil: str = "", rezim: str = "",
                         linia: str = "") -> dict:
        """Feed kalibracyjny dla Prognosty: historyczny win-rate z zamknietych spraw Danaco,
        opcjonalnie zawezony do profilu / rezimu / linii argumentacyjnej. Zwraca podstawe
        (liczba rozstrzygniec merytorycznych), win_rate (0..1) i komentarz. Brak danych =>
        win_rate None i jawne wskazanie, ze prognoza opiera sie wylacznie na grafie."""
        from danaco_strategia import wyniki as W
        return W.kalibracja_prognozy(katalog_portfela, profil=profil or None,
                                     rezim=rezim or None, linia=linia or None)

    @narz(tryb="RW")
    def prognoza_ilosciowa(katalog_sprawy: str, sygnatura: str,
                           katalog_portfela: str = "", wps: float = 0.0,
                           koszt_wlasny: float = 0.0, koszt_przeciwnika: float = 0.0) -> dict:
        """DanacoPrognoza (F4): wartosc oczekiwana sporu. Sklada sile grafu (armata glowna),
        historyczny rozklad wynikow (pętla wyników, zawezony do rezimu/profilu sprawy) oraz
        WPS+koszty w rozkład {wygrana pelna/czesciowa/oddalenie}, wartosc oczekiwana i BATNA.
        WPS brany z parametru lub z metryki (wartosc_przedmiotu_sporu). Bez grafu i historii —
        zwraca {_brak}. Zapisuje sekcje 'prognoza_ilosciowa' i znaczy slad w logu."""
        from danaco_strategia import prognoza as PR
        return PR.prognoza_sprawy(katalog_sprawy, sygnatura,
                                  katalog_portfela=katalog_portfela, wps=wps or None,
                                  koszt_wlasny=koszt_wlasny, koszt_przeciwnika=koszt_przeciwnika)

    # ══ DanacoUgoda — Negocjator: widełki ugodowe i spór vs ugoda (F5) ══
    @narz(tryb="RW")
    def ugoda_analiza(katalog_sprawy: str, sygnatura: str, katalog_portfela: str = "",
                      wps: float = 0.0, oferta: float = 0.0, perspektywa: str = "powod",
                      koszt_wlasny: float = 0.0, koszt_przeciwnika: float = 0.0,
                      horyzont_miesiace: int = 0, stopa_roczna: float = 0.0) -> dict:
        """DanacoUgoda (F5): widełki ugodowe i analiza spór vs ugoda. Liczy prognozę ilościową
        sprawy (BATNA = wartosc oczekiwana sporu) i wyprowadza widełki {dolna/rekomendowana/gorna}
        oraz — dla podanej `oferta` (>0) — rekomendację PRZYJMIJ/NEGOCJUJ/ODRZUC z perspektywy
        `powod`/`pozwany`. WPS z parametru lub metryki. Zapisuje sekcje 'ugoda' i slad w logu."""
        from danaco_strategia import ugoda as U
        return U.analiza_ugodowa_sprawy(
            katalog_sprawy, sygnatura, katalog_portfela=katalog_portfela, wps=wps or None,
            oferta=oferta if oferta > 0 else None, perspektywa=perspektywa,
            koszt_wlasny=koszt_wlasny, koszt_przeciwnika=koszt_przeciwnika,
            horyzont_miesiace=horyzont_miesiace or None, stopa_roczna=stopa_roczna)

    # ══ DanacoIntake/Recepcja — bramka pre-0: konflikt interesów i zgodność przyjęcia (F5) ══
    @narz(tryb="RW")
    def intake_pre0(katalog_sprawy: str, sygnatura: str, katalog_portfela: str = "") -> dict:
        """Bramka pre-0 (Recepcja/DanacoIntake) — najwczesniejsza kontrola toku: konflikt
        interesow wzgledem portfela (reprezentacja przeciw klientowi) oraz zgodnosc przyjecia
        (identyfikacja klienta + podstawa RODO z metryki). Zapisuje sekcje 'konflikt' i slad w
        logu; status PASS (wolno prowadzic) / FAIL (blokada krytyczna). Bramka pre-0 w gate_audyt
        (ktore=['pre-0']) czyta te sekcje."""
        from danaco_intake import konflikt as KF
        return KF.ocena_pre0(katalog_sprawy, sygnatura, katalog_portfela)

    # ══ DanacoDoreczenia — interfejs doręczeń i e-składania (F6) ══
    @narz(tryb="RO")
    def doreczenia_pakiet(profil_pisma: str, kanal: str, adresat: str,
                          zalaczniki: list | None = None) -> dict:
        """DanacoDoreczenia (F6): pakiet doreczeniowy + checklista gotowosci dla kanalu
        kanal in {e-doreczenia, portal_informacyjny, epu}. System NIE sklada ani nie podpisuje —
        podpis kwalifikowany i zlozenie pozostaja czynnoscia czlowieka."""
        from danaco_egzekucja import doreczenia as D
        return D.przygotuj_pakiet(profil_pisma, kanal, adresat, zalaczniki)

    @narz(tryb="RW")
    def doreczenia_zarejestruj(katalog_sprawy: str, sygnatura: str, doreczenie: dict,
                               termin: dict | None = None) -> dict:
        """DanacoDoreczenia (F6): odnotowuje doreczenie w sekcji 'doreczenia' (.danaco-index) i
        slad w logu. doreczenie: {pismo, kanal, kierunek (wychodzace/przychodzace), adresat,
        data_doreczenia}. Z `termin` ({nazwa, profil, rezim, termin_dni, podstawa}) rejestruje
        takze wezel czasu w magistrali terminow z data zdarzenia = data doreczenia (bieg terminu)."""
        from danaco_egzekucja import doreczenia as D
        return D.zarejestruj_doreczenie(katalog_sprawy, sygnatura, doreczenie, termin)

    # ══ DanacoMost — skrzynka HUB (_mcp_inbox/_mcp_outbox) + odbicie do vault ══
    #    Lokalny obieg dwukierunkowy z aplikacja DanacoHUB. Klientem MCP jest Claude:
    #    drenuje inbox (zlecenia operatora), wykonuje narzedzia wg presetu, odbija stan
    #    .danaco-index do vault (widocznosc w UI) i odklada wynik do outboxa.
    #    Faza 5: lease zleceń (hub_podejmij), finalizacja w kolejności
    #    outbox→inbox→vault (hub_zakoncz), pojednanie stanu (hub_pojednaj), maszyna
    #    stanów briefu (hub_brief_akceptuj).
    @narz(tryb="RO")
    def hub_plan(preset: str = "") -> dict:
        """DanacoMost: KONFIGURACJA OBIEGU + wykonywalny plan presetow. Zwraca rozwiazane
        sciezki skrzynek/vaulta (env DANACO_HUB_DIR / DANACO_MCP_* albo odkrycie znanej
        lokalizacji instalacji DanacoHUB), sekwencje narzedzi per preset
        (audyt|terminy|pismo|analiza|akcept_brief|etap|metadane|aktualizacja|wokanda), procedure petli wykonawczej i obsluge
        punktu kontrolnego. Petle 'obsluz skrzynke HUB' ZAWSZE zaczynaj od tego narzedzia."""
        from danaco_most import skrzynka as S
        out = S.preset_plan(preset)
        out["sciezki"] = S.hub_sciezki()
        return out

    @narz(tryb="RO")
    def hub_folder_kanoniczny(sygnatura: str, case_folder: str = "") -> dict:
        """DanacoMost: KONTRAKT NAZW katalogow akt HUB<->silnik (jedno zrodlo prawdy).
        Zwraca kanoniczna nazwe katalogu sprawy dla sygnatury (deterministyczny,
        bezpieczny slug — HUB i silnik licza tak samo; np. 'II K 1329/24' ->
        'II_K_1329-24'). Z `case_folder` sprawdza zgodnosc i wykrywa ROZJAZD_NAZW_KATALOGU,
        ktory po cichu zrywalby obieg zlecen (sync nie trafia w sprawe). HUB powinien
        wolac to narzedzie przy zakladaniu sprawy, by katalog akt i vault.folder mialy
        nazwe zgodna z silnikiem."""
        from danaco_most import skrzynka as S
        if case_folder:
            return {"sygnatura": sygnatura, **S.zgodnosc_folderu(case_folder, sygnatura)}
        return {"sygnatura": sygnatura, "kanoniczny": S.kanoniczny_folder(sygnatura)}

    @narz(tryb="RO")
    def hub_akta_lista(case_folder: str, sprawy_dir: str = "") -> dict:
        """DanacoMost: lista akt (dokumentow wejsciowych) w katalogu sprawy na wolumenie
        serwera — komplement uploadu HUB (HUB zapisuje pliki do sprawy/<case_folder>/).
        Pozwala potwierdzic/wyliczyc akta z telefonu PRZED analiza (intake). Pomija
        wewnetrzny rejestr i eksporty. Bez `sprawy_dir` sciezka z konfiguracji (hub_plan)."""
        from danaco_most import skrzynka as S
        return S.akta_lista(sprawy_dir or None, case_folder)

    @narz(tryb="RO")
    def hub_inbox_lista(katalog_inbox: str = "") -> list:
        """DanacoMost: lista zlecen operatora ze skrzynki _mcp_inbox (status=NOWE oraz
        W_TOKU z WYGASLYM lease — przejmowalne po awarii), pelne payloady {id, case_folder,
        sygnatura, preset, parametry, status}. Klient (Claude) drenuje te liste i wykonuje
        narzedzia wg `preset` (audyt|terminy|pismo|analiza|akcept_brief|etap|metadane|
        aktualizacja|wokanda). DRENAZ ZACZYNAJ od hub_pojednaj (dosylka zaleglych delt
        vault). Bez argumentu sciezka pochodzi z konfiguracji (hub_plan)."""
        from danaco_most import skrzynka as S
        return S.inbox_lista(katalog_inbox or None)

    @narz(tryb="RW")
    def hub_podejmij(job_id: str, katalog_inbox: str = "", lease_s: float = 0.0) -> dict:
        """DanacoMost: podejmuje zlecenie z LEASE — zapisuje do pliku zlecenia
        {status: W_TOKU, lease_do (= teraz + lease_s, domyslnie 15 min / env DANACO_LEASE_S),
        pid}. Zywy lease innego przebiegu = odmowa (LEASE_AKTYWNY); wygasly jest przejmowany
        (przejete=true). Preset 'pismo' przy briefie NIEAKTUALNYM jest odmawiany
        (BRIEF_NIEAKTUALNY) — pismo nie powstaje z briefu cofnietego pozniejszymi zapisami.
        Presety musza byc idempotentne na poziomie skutkow (powtorka po awarii bezpieczna)."""
        from danaco_most import skrzynka as S
        return S.podejmij_zlecenie(katalog_inbox or None, job_id,
                                   lease_s=lease_s if lease_s > 0 else None)

    @narz(tryb="RW")
    def hub_inbox_potwierdz(katalog_inbox: str = "", job_id: str = "",
                            status: str = "GOTOWE") -> dict:
        """DanacoMost: oznacza zlecenie statusem PRZETWARZANE/GOTOWE/BLAD — zdejmuje je z
        listy NOWE (idempotentne domkniecie obiegu po stronie inbox). Inny status jest
        odrzucany (NIEZNANY_STATUS). Bez katalog_inbox sciezka z konfiguracji (hub_plan)."""
        from danaco_most import skrzynka as S
        return S.inbox_potwierdz(katalog_inbox or None, job_id, status)

    @narz(tryb="RW")
    def hub_outbox_zapisz(katalog_outbox: str = "", job_id: str = "",
                          wynik: dict | None = None) -> dict:
        """DanacoMost: zapisuje odpowiedz na zlecenie do _mcp_outbox (atomowo). HUB czyta
        wynik i pokazuje go operatorowi. Wymagany ksztalt wyniku: {status: OK|BLAD|
        CZEKA_NA_OPERATORA, werdykt?, etap?, artefakty?: lista, log?: lista} — inny status
        jest odrzucany (NIEZNANY_STATUS_WYNIKU). Bez katalog_outbox sciezka z konfiguracji."""
        from danaco_most import skrzynka as S
        return S.outbox_zapisz(katalog_outbox or None, job_id, wynik or {})

    @narz(tryb="RW")
    def hub_zakoncz(job_id: str, wynik: dict, case_folder: str, sygnatura: str = "",
                    katalog_outbox: str = "", katalog_inbox: str = "",
                    vault_path: str = "", sprawy_dir: str = "") -> dict:
        """DanacoMost: finalizacja zlecenia w kolejnosci WYMUSZONEJ KODEM:
        1) wynik do outbox, 2) status zlecenia w inbox (GOTOWE|BLAD wg wynik.status),
        3) sync vault. Awaria w dowolnym punkcie jest bezpieczna — wynik nigdy nie ginie,
        zalegly sync dosyla hub_pojednaj. Zwraca {ok, kroki:{outbox, inbox, sync}};
        porazka samego syncu (VAULT_ZABLOKOWANY) nie uniewaznia finalizacji."""
        from danaco_most import skrzynka as S
        return S.zakoncz_zlecenie(job_id, wynik or {}, case_folder, sygnatura,
                                  katalog_outbox=katalog_outbox or None,
                                  katalog_inbox=katalog_inbox or None,
                                  vault_path=vault_path or None,
                                  sprawy_dir=sprawy_dir or None)

    @narz(tryb="RW")
    def hub_pojednaj(vault_path: str = "", sprawy_dir: str = "") -> dict:
        """DanacoMost: POJEDNANIE STANU (reconciliation,) — porownuje
        `zaktualizowano` + `wersja_sekcji` wszystkich spraw z katalogu spraw z odciskiem
        `sync_zrodlo` w vault.json i DOSYLA brakujace delty (sync_vault per sprawa).
        Uruchamiaj na POCZATKU kazdego drenazu skrzynki oraz po kazdym VAULT_ZABLOKOWANY —
        nieudany sync to opoznienie, nie utrata stanu. Zwraca raport
        {sprawdzono, doslano, pominieto, bledy}. Bez argumentow sciezki z konfiguracji."""
        from danaco_most import skrzynka as S
        return S.pojednaj_stan(vault_path or None, sprawy_dir or None)

    @narz(tryb="RW")
    def hub_brief_akceptuj(katalog_sprawy: str, sygnatura: str) -> dict:
        """DanacoMost: akceptacja briefu przez operatora (pierwszy krok presetu
        'akcept_brief'; maszyna stanow briefu,): DO_AKCEPTACJI → ZAAKCEPTOWANY
        z migawka podstawy (wersje sekcji fakty/strategia/cytaty + hash grafu). Odmowy:
        BRAK_BRIEFU (brief jeszcze nie powstal), BRIEF_NIEAKTUALNY (podstawa zmienila sie
        po powstaniu briefu — najpierw regeneracja presetem 'pismo'). Pozniejszy zapis
        sekcji wplywajacej cofa akceptacje (NIEAKTUALNY) — pilnuje tego zbierz_stan."""
        from danaco_most import skrzynka as S
        return S.brief_akceptuj(katalog_sprawy, sygnatura)

    @narz(tryb="RW")
    def hub_metadane_zapisz(case_folder: str, metadane: dict | None = None,
                            vault_path: str = "") -> dict:
        """DanacoMost (preset 'metadane'/'ewidencja'): zapis metadanych sprawy
        USTALONYCH Z TRESCI AKT do banera rekordu vault.cases[] HUB-a. Dozwolone pola:
        sygnatura, klient, rola, strona_przeciw, sad, rodzaj, wps, data_poczatkowa,
        etap, termin, termin_label, opis_naglowka, reprezentacja, reprezentacja_przeciw,
        prowadzacy, przedmiot, termin_posiedzenia, termin_posiedzenia_label.
        Pola ANALITYCZNE (zagniezdzone w 'sprawa_dane' — przekaz jako
        metadane['sprawa_dane']={...} ALBO plaskie klucze o tych nazwach):
        podstawa_prawna, status_dowodow, ocena_ryzyka, sedzia, wydzial,
        pelnomocnik_przeciw, rezultat.
        Tylko wartosci niepuste (pole nieustalone POMIN — nie nadpisuje); inne klucze
        odrzucane.
        WAZNE — ROZBIJAJ NA OSOBNE POLA (nie wrzucaj wszystkiego do klient/sad):
        - 'reprezentacja' = pelnomocnik NASZEJ strony (np. 'adw. Jakub Nieslanik,
          z urzedu'); 'reprezentacja_przeciw' = pelnomocnik strony przeciwnej (np.
          'r.pr. Jan Nowak') — wyodrebnij z tresci akt do osobnych pol, nie tylko w 'klient'.
        - 'prowadzacy' / 'sedzia' = sklad orzekajacy / sedzia-referent (np. 'SSR
          Malgorzata Srokol') — wyodrebnij do osobnego pola, nie tylko w 'sad'.
        - 'przedmiot' (oraz 'rodzaj') = realny PRZEDMIOT sprawy (np. 'Zazalenie na
          postanowienie o odmowie wszczecia sledztwa'), a nie ogolne 'Inna'.
        - 'termin_posiedzenia' = data najblizszego posiedzenia/rozprawy (+ '_label' opis).
        - sprawa_dane: 'podstawa_prawna' (kwalifikacja/przepisy wiodace z LEX),
          'status_dowodow' (zwiezla ocena materialu dowodowego), 'ocena_ryzyka'
          (prognoza/BATNA) — wypelnij po analizie sprawy.
        Operacja na zlecenie operatora (klik w UI) — jedyny autoryzowany wyjatek od
        rozdzialu autorytetu."""
        from danaco_most import skrzynka as S
        return S.metadane_zapisz(vault_path or None, case_folder, metadane or {})

    @narz(tryb="RW")
    def hub_sync_vault(case_folder: str, sygnatura: str = "",
                       vault_path: str = "", sprawy_dir: str = "") -> dict:
        """DanacoMost: odbija stan sprawy z `.danaco-index` (etap, audyt_gate, bramy,
        artefakty, brief→inbox) do rekordu vault.cases[] HUB-a (match po `folder`). Atomowo;
        nadpisuje WYLACZNIE pola sync-back — nie tyka danych wejsciowych operatora. To kierunek
        silnik→HUB: czyni wyniki silnika widocznymi w UI aplikacji. Bez vault_path/sprawy_dir
        sciezki pochodza z konfiguracji (hub_plan)."""
        from danaco_most import skrzynka as S
        return S.sync_vault(vault_path or None, sprawy_dir or None, case_folder,
                            sygnatura or None)

    # ══ N7 DanacoPulpit — projekcja 17 sekcji vault 2.2 (MASTER §5 N7/§6.5) ══
    #    JEDEN WRITER vault (R-4): tryb 'delta' bierze TEN SAM lock plikowy co
    #    hub_sync_vault (danaco_most.skrzynka._blokada_vault) — zakaz drugiego
    #    pisarza vault. Pulpit jednak NIE pisze — lock chroni spójny odczyt
    #    read-modify-write toczący się równolegle po stronie sync-backu.
    @narz(tryb="RO")
    def hub_pulpit(sygnatura: str = "", tryb: str = "pelny", case_folder: str = "",
                   vault_path: str = "") -> dict:
        """DanacoPulpit (N7): projekcja stanu sprawy z vault.json na 17 sekcji 2.2
        → komponenty UI pulpitu HUB. tryb: 'pelny' (wszystkie 17 sekcji + status
        wymaga_uzupelnienia + meta), 'delta' (te same dane, ale odczyt POD wspólnym
        lockiem vault — R-4, spójny względem trwającego sync-backu), 'terminy'
        (wyłącznie sekcja terminy + sygnały świateł czasu). Identyfikacja sprawy po
        `sygnatura` (match vault.cases[].sygnatura) albo `case_folder` (match .folder).
        Read-only: pulpit projektuje, nie pisze (jeden writer vault = sync-back).
        Brak rekordu → BRAK_SPRAWY_W_VAULT; brak konfiguracji → BRAK_KONFIGURACJI_HUB."""
        from danaco_most import skrzynka as S
        if tryb not in ("pelny", "delta", "terminy"):
            raise DanacoError("NIEZNANY_TRYB",
                              "tryb pulpitu musi być 'pelny', 'delta' albo 'terminy'",
                              {"tryb": tryb, "dozwolone": ["pelny", "delta", "terminy"]})
        vp = S._rozwiaz(vault_path or None, "vault")
        if vp is None:
            raise DanacoError("BRAK_KONFIGURACJI_HUB",
                              "nierozwiązana ścieżka vault.json (ustaw DANACO_HUB_DIR / "
                              "DANACO_VAULT albo podaj vault_path)", {})

        def _projektuj(v: dict) -> dict:
            if not isinstance(v, dict) or "cases" not in v:
                raise DanacoError("BRAK_VAULT", "vault.json nie zawiera 'cases'",
                                  {"vault": str(vp)})
            cel = None
            for c in v.get("cases", []):
                if sygnatura and c.get("sygnatura") == sygnatura:
                    cel = c
                    break
                if case_folder and c.get("folder") == case_folder:
                    cel = c
                    break
            if cel is None:
                raise DanacoError("BRAK_SPRAWY_W_VAULT",
                                  "brak rekordu sprawy w vault dla podanej "
                                  "sygnatury/folderu",
                                  {"sygnatura": sygnatura, "folder": case_folder})
            return _pulpit_projekcja(S, cel, tryb)

        # tryb 'delta': odczyt pod wspólną blokadą plikową vault (R-4). Czysty
        # odczyt, ale lock gwarantuje, że nie zobaczymy połowicznego stanu w trakcie
        # sync-backowego read-modify-write. 'pelny'/'terminy' — odczyt bez locka
        # (migawka wystarcza dla renderu, taniej; spójność końcowa przez sync_zrodlo).
        if tryb == "delta":
            blokada = S._blokada_vault(vp)
            if not blokada.zajmij():
                raise DanacoError("VAULT_ZABLOKOWANY",
                                  "inny proces trzyma vault.json — ponów projekcję "
                                  "(delta dzieli lock z hub_sync_vault, R-4)",
                                  {"lock": str(blokada.lock)})
            try:
                v = S._czytaj_json(vp)
                return _projektuj(v)
            finally:
                blokada.zwolnij()
        v = S._czytaj_json(vp)
        return _projektuj(v)

    # ══ N1 DanacoSentinel — sonda niezawodności (MASTER §5 N1/§6.5) ══
    #    Probe MUSI wykonać REALNE zapytanie lex_* i ocenić LEX_TRACE (nie status
    #    etapu) — domyka cichy błąd rdzenia antyhalucynacyjnego.
    @narz(tryb="RO")
    def hub_sentinel_probe(sygnatura: str = "", zakres: str = "lex",
                           narzedzia_wymagane: list | None = None,
                           katalog_sprawy: str = "") -> dict:
        """DanacoSentinel / sentinel_probe (N1): sonda niezawodności rdzenia LEX.
        (Nazwa narzędzia z prefiksem rodziny `hub_` — kanon RODZINY w core/registry.py;
        funkcja logiczna = sentinel_probe wg MASTER §5 N1/§6.5.) Wykonuje REALNE
        zapytanie lex_* (nie czyta statusu etapu) i ocenia świeży LEX_TRACE:
        czy nawigator zwrócił trafienia (liczba) i z jaką latencją (ms). Rozróżnia
        awarię importu lokalnego (kontrakty_lokalne_ok=false) od pustej/niepełnej
        odpowiedzi LEX. Zwraca {kontrakty_lokalne_ok, narzedzia:[{nazwa,dostepne,
        zrodlo,latencja_ms,trafienia}], rekomendacja:'STOP|KONTYNUUJ|DEGRADED',
        blokady[]}. STOP = rdzeń niedostępny/baza padła; DEGRADED = działa, lecz
        ślad niepełny lub brak trafień; KONTYNUUJ = pełny ślad z trafieniami."""
        wymagane = [str(n) for n in (narzedzia_wymagane or []) if str(n).strip()] \
            or ["lex_szukaj"]
        return _sentinel_probe(ctx, sygnatura, zakres, wymagane,
                               katalog_sprawy or None)

    # ══ N3 DanacoUgoda — warstwa zbiorcza NAD prognoza_ilosciowa/ugoda_analiza ══
    #    [KOREKTA MASTER §5 N3] narzędzia bazowe JUŻ ISTNIEJĄ — to agregat nad
    #    nimi, nie budowa nowych. Spina WPS + p_sukces + widełki w jednej zwrotce.
    @narz(tryb="RW")
    def ugoda_zbiorcza(katalog_sprawy: str, sygnatura: str, katalog_portfela: str = "",
                       wps: float = 0.0, oferta: float = 0.0, perspektywa: str = "powod",
                       koszt_wlasny: float = 0.0, koszt_przeciwnika: float = 0.0,
                       horyzont_miesiace: int = 0, stopa_roczna: float = 0.0) -> dict:
        """DanacoUgoda zbiorcza (N3): warstwa NAD istniejącymi prognoza_ilosciowa
        i ugoda_analiza — nie buduje nowych modeli, składa ich wynik w jeden kontrakt
        {wps, p_sukces, widelki:{prog_odejscia, rownowaga, kotwica}, rekomendacja,
        ev_powod, batna}. Woła ugoda_analiza (która liczy prognozę i widełki), po czym
        mapuje widełki {dolna→prog_odejscia, rekomendowana→rownowaga, gorna→kotwica}.
        Bez grafu i historii — {_brak} z powodem (nigdy pusto, MASTER §4.4). WPS z
        parametru lub metryki; `oferta`>0 dodaje rekomendację PRZYJMIJ/NEGOCJUJ/ODRZUC."""
        from danaco_strategia import ugoda as U
        baza = U.analiza_ugodowa_sprawy(
            katalog_sprawy, sygnatura, katalog_portfela=katalog_portfela,
            wps=wps or None, oferta=oferta if oferta > 0 else None,
            perspektywa=perspektywa, koszt_wlasny=koszt_wlasny,
            koszt_przeciwnika=koszt_przeciwnika,
            horyzont_miesiace=horyzont_miesiace or None, stopa_roczna=stopa_roczna)
        if not isinstance(baza, dict) or baza.get("_brak"):
            return baza if isinstance(baza, dict) else {"_brak": True,
                                                        "powod": "ugoda_analiza zwróciła pusty wynik"}
        # Kształt zwrotki analiza_ugodowa_sprawy (ścieżka sukcesu): widelki_ugodowe +
        # prowenancja{ev,p_wygranej,wps,zrodla_prognozy} (ev = EV = BATNA, jedno
        # traktowanie czasu) + opcjonalnie spor_vs_ugoda. Brak tu osobnego 'prognoza'.
        widelki = baza.get("widelki_ugodowe") or {}
        prow = baza.get("prowenancja") or {}
        spor = baza.get("spor_vs_ugoda") or {}
        ev = prow.get("ev")
        out = {
            "metoda": "warstwa zbiorcza N3 nad prognoza_ilosciowa + ugoda_analiza",
            "wps": prow.get("wps"),
            # p_sukces = prawdopodobieństwo wygranej (pełna+częściowa) z prognozy
            "p_sukces": prow.get("p_wygranej"),
            # EV powoda = BATNA = racjonalny próg ugody (komparator F5)
            "ev_powod": ev,
            "batna": ev,
            # widełki w nazewnictwie kontraktu §6.5: prog_odejscia/rownowaga/kotwica
            "widelki": {
                "prog_odejscia": widelki.get("dolna"),
                "rownowaga": widelki.get("rekomendowana"),
                "kotwica": widelki.get("gorna"),
            },
            "widelki_surowe": widelki,
            "rekomendacja": spor.get("rekomendacja"),
            "spor_vs_ugoda": spor or None,
            "perspektywa": baza.get("perspektywa"),
            "zrodla": prow.get("zrodla_prognozy"),
            "uwaga": baza.get("uwaga"),
        }
        return out

    # ══ N8 DanacoChat — router A–D + zmiany sekcji vault pod guardem (MASTER §5/§6.4) ══
    @narz(tryb="RO")
    def hub_czat_klasyfikuj(tresc: str) -> dict:
        """DanacoChat / czat_klasyfikuj (N8): router typu wiadomości operatora.
        (Prefiks `hub_czat_*` — forma sankcjonowana w MASTER §6.5; kanon RODZINY.)
        Rozpoznaje 5 typów
        — A 'zapytanie' · B 'korekta_danych' · C 'korekta_artefaktu' · D
        'zlecenie_etapu' · E 'zgloszenie_zastrzezen' (reanaliza — wykonanie w M2).
        Zwraca {typ, pewnosc, sygnaly[], obslugiwany_w_M1, sekcja_docelowa?}.
        Heurystyka słów kluczowych — deterministyczna, priorytet D>E>C>B>A."""
        wynik = _czat_klasyfikuj(tresc)
        wynik["obslugiwany_w_M1"] = wynik["typ"] != "zgloszenie_zastrzezen"
        if wynik["typ"] in CZAT_TYP_DO_SEKCJI:
            wynik["sekcja_docelowa"] = CZAT_TYP_DO_SEKCJI[wynik["typ"]]
        return wynik

    @narz(tryb="RW")
    def hub_czat_wiadomosc(katalog_sprawy: str, sygnatura: str, tresc: str,
                           typ: str = "", artefakt_id: str = "",
                           sekcja: str = "", dane: dict | None = None) -> dict:
        """DanacoChat / czat_wiadomosc (N8 A–D): przyjmuje wiadomość operatora,
        klasyfikuje (lub używa
        podanego `typ`) i — dla typów B/C — zapisuje korektę do sekcji vault POD
        GUARDEM C-3 (sekcje chronione meta/terminy/ewidencja/akta/chronologia nigdy
        nie są nadpisywane). Każda wiadomość jest dopisywana do sekcji 'czat_historia'
        (ślad rozmowy). Typ A (zapytanie) i D (zlecenie_etapu) nie mutują sekcji
        merytorycznych — D zwraca wskazówkę zlecenia dla orchestratora; E
        (zgloszenie_zastrzezen) jest odraczany do M2 (CZEKA_NA_REANALIZE).
        Zwraca {ok, typ, zapisane_sekcje[], blokady[], wpis_czatu}."""
        return _czat_wiadomosc(katalog_sprawy, sygnatura, tresc,
                               typ or None, artefakt_id or None,
                               sekcja or None, dane or None)

    # ══ N4 DanacoKorespondencja — analiza pisma przychodzącego (MASTER §5 N4) ══
    @narz(tryb="RO")
    def hub_pisma_in_analiza(sciezka_pdf: str = "", tresc: str = "") -> dict:
        """DanacoKorespondencja / pisma_in_analiza (N4): analiza pisma PRZYCHODZĄCEGO.
        (Nazwa z prefiksem rodziny `hub_` — kanon RODZINY w core/registry.py; funkcja
        logiczna = pisma_in_analiza wg MASTER §5 N4.)
        Źródło: `tresc` (tekst wklejony) ALBO `sciezka_pdf` (ekstrakcja tekstu, gdy
        dostępny czytnik pypdf/PyPDF2). Heurystyka lokalna (bez LLM, deterministyczna)
        rozpoznaje: typ_pisma (zobowiazanie_sadu/wezwanie/odpowiedz_na_pozew/apelacja/
        zazalenie/sprzeciw/nakaz_zaplaty/wyrok/postanowienie/...), zadania nałożone na
        adresata, zarzuty strony przeciwnej (przedawnienie/legitymacja/potrącenie/...),
        wzmianki terminowe (z liczbą dni, gdy w treści) oraz szkielet proponowanej
        odpowiedzi (profil reakcji + punkty do adresowania — treść redaguje Redakcja).
        Zwraca {typ_pisma, zadania[], zarzuty[], terminy_wykryte[], proponowana_odpowiedz,
        zrodlo}. Brak treści → {_brak, powod} (nigdy pusto, MASTER §4.4)."""
        return _pisma_in_analiza(sciezka_pdf or "", tresc or "")

    # ══ N5 DanacoWokanda — widok portfelowy spraw sort. po dni_pozostalo (MASTER §5 N5) ══
    @narz(tryb="RO")
    def hub_wokanda_zbierz(horyzont_dni: int = 30, prog_stagnacji: int = 30,
                           vault_path: str = "", katalog_portfela: str = "",
                           dzis: str = "") -> dict:
        """DanacoWokanda / wokanda_zbierz (N5): zbiera widok portfelowy spraw na
        `horyzont_dni`. (Nazwa z prefiksem rodziny `hub_` — kanon RODZINY w
        core/registry.py; funkcja logiczna = wokanda_zbierz wg MASTER §5 N5.)
        Łączy vault.cases[] (strony, etap, meta) z magistralą terminów
        (terminy_portfel → najbliższy termin, dni_pozostalo) i zaznacza stagnację (NP-1).
        Każdy wiersz: {sygnatura, strony, etap, najblizszy_termin, dni_pozostalo, swiatlo,
        stagnacja}. Sort ROSNĄCO po dni_pozostalo (sprawy bez terminu na końcu); pokazuje
        sprawy z terminem w horyzoncie LUB w stagnacji (zaniedbane nie wypadają z widoku).
        Ścieżki vault/portfela z konfiguracji (hub_plan) gdy nie podane. Read-only.
        Brak konfiguracji → BRAK_KONFIGURACJI_HUB; brak 'cases' → BRAK_VAULT."""
        from datetime import date
        from danaco_most import skrzynka as S
        from danaco_terminy import magistrala as M
        vp = S._rozwiaz(vault_path or None, "vault")
        if vp is None:
            raise DanacoError("BRAK_KONFIGURACJI_HUB",
                              "nierozwiązana ścieżka vault.json (ustaw DANACO_HUB_DIR / "
                              "DANACO_VAULT albo podaj vault_path)", {})
        v = S._czytaj_json(vp)
        if not isinstance(v, dict) or "cases" not in v:
            raise DanacoError("BRAK_VAULT", "vault.json nie zawiera 'cases'",
                              {"vault": str(vp)})
        cases = v.get("cases") or []
        # portfel terminów: katalog spraw z konfiguracji albo podany
        kp = katalog_portfela or (S._rozwiaz(None, "sprawy_dir") and
                                  str(S._rozwiaz(None, "sprawy_dir"))) or ""
        portfel = {"sprawy": []}
        if kp:
            try:
                portfel = M.skanuj_portfel(kp, dzis or None)
            except Exception as e:  # noqa: BLE001 — brak terminów nie blokuje wokandy
                portfel = {"sprawy": [], "_ostrzezenie": f"portfel terminów: {e}"}
        try:
            d = date.fromisoformat(dzis) if dzis else date.today()
        except Exception:
            d = date.today()
        wynik = _wokanda_projekcja(cases, portfel, int(horyzont_dni or 30),
                                   int(prog_stagnacji or 30), d)
        if portfel.get("_ostrzezenie"):
            wynik["_ostrzezenie"] = portfel["_ostrzezenie"]
        return wynik

    # ══ NP-1 DanacoWatch — stagnacja (bez terminu i bez czynności > N dni) ══
    @narz(tryb="RO")
    def hub_wokanda_stagnacja(prog_dni: int = 30, vault_path: str = "",
                              katalog_portfela: str = "", dzis: str = "") -> dict:
        """DanacoWatch / NP-1 (prefiks rodziny `hub_` — kanon RODZINY w
        core/registry.py): sprawy w STAGNACJI — bez biegnącego terminu ORAZ bez
        czynności od > `prog_dni` (wg `zaktualizowano` rekordu vault). Helper wokandy:
        łączy vault.cases[] z terminy_portfel i zwraca {prog_dni, stagnujace:[{sygnatura,
        folder, dni_bez_czynnosci, etap, powod}], liczba}. Sprawy nigdy nieaktualizowane
        też są kandydatami. Read-only. (Komplement terminy_manager_stagnacja, który liczy
        wyłącznie z plików terminów — tu źródłem jest vault: stagnacja = brak terminu I
        brak ruchu w rekordzie.)"""
        from datetime import date
        from danaco_most import skrzynka as S
        from danaco_terminy import magistrala as M
        vp = S._rozwiaz(vault_path or None, "vault")
        if vp is None:
            raise DanacoError("BRAK_KONFIGURACJI_HUB",
                              "nierozwiązana ścieżka vault.json (ustaw DANACO_HUB_DIR / "
                              "DANACO_VAULT albo podaj vault_path)", {})
        v = S._czytaj_json(vp)
        if not isinstance(v, dict) or "cases" not in v:
            raise DanacoError("BRAK_VAULT", "vault.json nie zawiera 'cases'",
                              {"vault": str(vp)})
        cases = v.get("cases") or []
        kp = katalog_portfela or (S._rozwiaz(None, "sprawy_dir") and
                                  str(S._rozwiaz(None, "sprawy_dir"))) or ""
        mapa_term = {}
        if kp:
            try:
                portfel = M.skanuj_portfel(kp, dzis or None)
                for s in (portfel.get("sprawy") or []):
                    folder = s.get("katalog")
                    nazwa = (folder.rsplit("/", 1)[-1].rsplit("\\", 1)[-1]
                             if folder else None)
                    if nazwa:
                        mapa_term[nazwa] = s.get("najblizszy")
            except Exception:
                mapa_term = {}
        try:
            d = date.fromisoformat(dzis) if dzis else date.today()
        except Exception:
            d = date.today()
        return _stagnacja_wykryj(cases, mapa_term, int(prog_dni or 30), d)

    # ══ N8 Typ E DanacoChat — reanaliza zakresowa pod guardem C-3 (MASTER §6.4) ══
    @narz(tryb="RW")
    def hub_czat_reanalizuj(sygnatura: str, scope: str = "strategia",
                            komponenty: list | None = None,
                            katalog_sprawy: str = "",
                            sekcje_docelowe: list | None = None) -> dict:
        """DanacoChat / czat_reanalizuj (N8 Typ E, MASTER §6.4 C-3): reanaliza WĄSKIEGO
        zakresu na zgłoszenie zastrzeżeń operatora — BEZ restartu całej sprawy. Realizuje
        GUARD_SEKCJI: sekcje chronione (terminy/ewidencja/akta/meta/chronologia) NIGDY nie
        są nadpisywane → gdy żądanie dotyczy tylko ich, ok:false (kod GUARD_SEKCJI); sekcje
        pisalne (briefing/ryzyko) → zarejestrowanie żądania reanalizy (znacznik addytywny;
        wyliczenie treści należy do orchestratora/komponentów C-1). Prowadzi OSOBNY licznik
        ZAWRÓĆ (sekcja 'reanaliza_stan' — nie miesza się z licznikiem pełnego pipeline, §3.6).
        Zmiana briefing.wiodaca_linia → checkpoint WIODACA_LINIA (zatwierdza operator).
        scope domyślnie 'strategia' → komponenty contra/trigger/sedzia. Zwraca {ok,
        sekcje_pisalne_zapisane[], sekcje_chronione[], komponenty_zakres[], licznik_zawroc,
        checkpoint}. Brak sprawy → BRAK_SPRAWY."""
        return _czat_reanalizuj(
            katalog_sprawy or "", sygnatura, scope,
            [str(k) for k in (komponenty or []) if str(k).strip()],
            [str(s) for s in (sekcje_docelowe or []) if str(s).strip()])
