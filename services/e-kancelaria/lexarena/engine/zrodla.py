# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Źródła sesji LexAreny: deterministyczne wyszukanie przepisów i orzeczeń w bazie Danaco LEX przez przepisy-proxy.

Trasa /zrodla woła `pobierz` raz, przy zakładaniu sesji (bez modelu i bez Code CLI). Zapytania powstają regułami:
artykuły wymienione w opisie, tabela kategoria -> przepisy i frazy oraz dwie frazy z opisu. Wywołania idą do
`LEXARENA_ENGINE_LEX_URL`/szukaj (proxy 3200: semafor 4, kolejka 8, 25 s na wywołanie), nie więcej niż ROWNOLEGLE naraz,
w jednym terminie całościowym (TERMIN_S). Pierwsze 503 (baza obciążona) albo brak połączenia z proxy kończy
wysyłanie dalszych zapytań, a wynik jest wtedy sesją bez źródeł (puste listy, powód w `brak`). Wynik ma kształt:

  {"wersja": 1, "zapytania": [{"zakres", "zapytanie", "wynik"}], "przepisy": [{"id": "P1", "oznaczenie", "akt", "numer",
   "tresc"}], "orzeczenia": [{"id": "O1", "sygnatura", "sad", "data", "teza"}], "brak": [kody braków]}

Moduł nie loguje treści zapytań (pochodzą z opisu sprawy).
"""

import concurrent.futures
import json
import os
import re
import threading
import time
import urllib.error
import urllib.request

WERSJA = 1
LEX_URL = re.sub(r"/szukaj/?$", "", os.environ.get("LEXARENA_ENGINE_LEX_URL", "http://127.0.0.1:3200").rstrip("/"))
TERMIN_S = float(os.environ.get("LEXARENA_ENGINE_ZRODLA_TERMIN", "45"))
LIMIT_WYWOLANIA_S = 26.0  # proxy przerywa wyszukiwanie po 25 s
ROWNOLEGLE = 4
MAKS_ZAPYTAN = 8
LICZBA = {"przepisy": 6, "orzecznictwo": 8}
MAKS_PRZEPISOW = 6
MAKS_ORZECZEN = 8
MAKS_TRESC = 600
MAKS_TEZA = 500
MAKS_FRAZA_SLOW = 8
BLEDY_KONCZACE = ("baza_obciazona", "proxy_niedostepny")

# Kategoria sprawy -> przepisy (frazy do zakresu „przepisy”) i fraza do zakresu „orzecznictwo”.
TABELA_KATEGORII = {
    "pismo-sad": (("termin do wniesienia pisma procesowego kpc", "doręczenie pism sądowych kpc"),
                  ("skutki doręczenia pisma sądowego a bieg terminu procesowego",)),
    "umowa-podpis": (("art. 353 kc swoboda umów", "art. 385 kc niedozwolone postanowienia umowne"),
                     ("wykładnia umowy i niedozwolone postanowienia umowne",)),
    "sprawa-umowa": (("art. 471 kc odpowiedzialność dłużnika za niewykonanie zobowiązania", "art. 484 kc kara umowna"),
                     ("niewykonanie umowy odszkodowanie i kara umowna",)),
    "rozwod": (("art. 56 kro rozkład pożycia małżonków", "art. 58 kro orzeczenie o winie rozkładu pożycia"),
               ("rozwód rozkład pożycia i władza rodzicielska",)),
    "windykacja": (("art. 118 kc przedawnienie roszczeń", "art. 505 kpc sprzeciw od nakazu zapłaty"),
                   ("przedawnienie roszczeń z faktury i nakaz zapłaty",)),
    "wyrok-odwolanie": (("art. 367 kpc apelacja", "art. 368 kpc treść apelacji"),
                        ("apelacja termin i zarzuty",)),
    "podejrzany": (("art. 74 kpk oskarżony nie ma obowiązku dowodzenia swej niewinności", "art. 53 kk dyrektywy wymiaru kary"),
                   ("zarzut popełnienia przestępstwa, wymiar kary i prawo do obrony w postępowaniu karnym",)),
    "praca": (("art. 45 kp roszczenia pracownika po wypowiedzeniu umowy", "art. 56 kp rozwiązanie umowy bez wypowiedzenia"),
              ("wypowiedzenie umowy o pracę i odwołanie do sądu pracy",)),
    "firma": (("art. 299 ksh odpowiedzialność członków zarządu", "art. 355 kc należyta staranność przedsiębiorcy"),
              ("odpowiedzialność za zobowiązania spółki",)),
    "spadek": (("art. 922 kc spadek", "art. 991 kc zachowek"), ("zachowek dział spadku i dziedziczenie",)),
    "konsument": (("art. 385 kc niedozwolone postanowienia w umowach z konsumentami", "art. 556 kc rękojmia za wady rzeczy"),
                  ("rękojmia i niedozwolone klauzule umowne w umowach z konsumentami",)),
    "inne": (("art. 6 kc ciężar dowodu",), ("ciężar dowodu w procesie cywilnym",)),
}

AKTY = {
    "kc": "kc", "kpc": "kpc", "kro": "kro", "kp": "kp", "kk": "kk", "kpk": "kpk", "ksh": "ksh", "kpa": "kpa",
    "kodekscywilny": "kc", "kodeksucywilnego": "kc", "kodekspostępowaniacywilnego": "kpc",
    "kodeksupostępowaniacywilnego": "kpc", "kodeksrodzinnyiopiekuńczy": "kro", "kodeksurodzinnegoiopiekuńczego": "kro",
    "kodekspracy": "kp", "kodeksupracy": "kp", "kodekskarny": "kk", "kodeksukarnego": "kk",
    "kodekspostępowaniakarnego": "kpk", "kodeksupostępowaniakarnego": "kpk",
    "kodeksspółekhandlowych": "ksh", "kodeksuspółekhandlowych": "ksh",
}
_AKT_WZ = (r"(?:k\.?\s?p\.?\s?c\.?|k\.?\s?r\.?\s?o\.?|k\.?\s?p\.?\s?a\.?|k\.?\s?p\.?\s?k\.?|k\.?\s?s\.?\s?h\.?|k\.?\s?c\.?|k\.?\s?p\.?|k\.?\s?k\.?"
           r"|kodeks(?:u)?\s+(?:postępowania\s+cywilnego|postępowania\s+karnego|rodzinnego\s+i\s+opiekuńczego|spółek\s+handlowych|cywilnego|pracy|karnego)|kodeks\s+(?:cywilny|karny))")
ARTYKUL = re.compile(r"\bart\.?\s*(?P<numer>\d{1,4}\s?[a-z]?)(?:\s*(?:§|par\.?)\s*\d+)?(?:\s*ust\.?\s*\d+)?(?:\s*pkt\.?\s*\d+)?(?:\s*lit\.?\s*[a-z]\)?)?\s*(?P<akt>" + _AKT_WZ + r")(?![\wąćęłńóśźż])",
                     re.IGNORECASE)
ZDANIE = re.compile(r"[^.!?\n]+")
SLOWO = re.compile(r"[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]{4,}")
POMIJANE = frozenset((
    "oraz", "który", "która", "które", "których", "przez", "jest", "była", "było", "byli", "mnie", "będzie", "także",
    "tylko", "został", "została", "zostało", "moja", "mojej", "mojego", "swoje", "swojej", "tego", "tych", "jego", "żeby",
    "ponieważ", "chcę", "chce", "chciałbym", "chciałabym", "mamy", "miał", "miała", "bardzo", "jakie", "jaki", "gdzie",
    "kiedy", "przed", "który", "teraz", "więc", "jeszcze", "przy", "oraz", "jako", "niego", "niej", "nich", "dlatego",
    "która", "oraz", "żadnych", "wszystko", "dopiero", "również", "wtedy", "który", "mają", "ich", "czyli"))


class BladLex(Exception):
    """Wywołanie przepisy-proxy nie dało listy trafień; `kod` trafia do pola `brak` wyniku."""

    def __init__(self, kod: str):
        super().__init__(kod)
        self.kod = kod


def wywolaj_szukaj(zapytanie: str, zakres: str, liczba: int, limit_s: float, url: str = "") -> list:
    """Jedno wywołanie POST /szukaj przepisy-proxy; zwraca listę `scalone` (pola bez wiodącego podkreślenia)."""
    cialo = json.dumps({"zapytanie": zapytanie, "zakres": zakres, "liczba": liczba}, ensure_ascii=False).encode("utf-8")
    zadanie = urllib.request.Request((url or LEX_URL) + "/szukaj", data=cialo, method="POST",
                                     headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(zadanie, timeout=max(1.0, limit_s)) as odp:
            tresc = odp.read()
    except urllib.error.HTTPError as blad:
        blad.close()
        raise BladLex("baza_obciazona" if blad.code == 503 else f"proxy_kod_{blad.code}") from None
    except urllib.error.URLError as blad:
        przyczyna = getattr(blad, "reason", None)
        raise BladLex("przekroczony_czas" if isinstance(przyczyna, TimeoutError) else "proxy_niedostepny") from None
    except TimeoutError:
        raise BladLex("przekroczony_czas") from None
    except OSError:
        raise BladLex("proxy_niedostepny") from None
    try:
        koperta = json.loads(tresc)
        lista = koperta["dane"]["scalone"]
    except (ValueError, KeyError, TypeError):
        raise BladLex("zla_odpowiedz_proxy") from None
    if not koperta.get("ok") or not isinstance(lista, list):
        raise BladLex("zla_odpowiedz_proxy")
    return [{(k[1:] if k.startswith("_") else k): v for k, v in w.items()} for w in lista if isinstance(w, dict)]


def artykuly_z_opisu(opis: str, ile: int = 2) -> list:
    """Odwołania „art. N kodeks” z opisu jako zapytania („art. 505 kpc”); bez powtórzeń, w kolejności."""
    wynik = []
    for m in ARTYKUL.finditer(opis or ""):
        akt = AKTY.get(re.sub(r"[\s.]", "", m.group("akt").lower()))
        if not akt:
            continue
        numer = "".join(m.group("numer").split()).lower()
        zapytanie = f"art. {numer} {akt}"
        if zapytanie not in wynik:
            wynik.append(zapytanie)
    return wynik[:ile]


def _znaczace(zdanie: str) -> list:
    return [s for s in SLOWO.findall(zdanie) if s.lower() not in POMIJANE]


def frazy_z_opisu(opis: str, ile: int = 2) -> list:
    """Do dwóch fraz z opisu: pierwsze zdanie z treścią i zdanie z największą liczbą słów znaczących
    (przy jednym zdaniu jego dalszy ciąg); fraza to do MAKS_FRAZA_SLOW słów znaczących."""
    zdania = [_znaczace(z) for z in ZDANIE.findall(opis or "")]
    zdania = [z for z in zdania if len(z) >= 3]
    if not zdania:
        return []
    frazy = [" ".join(zdania[0][:MAKS_FRAZA_SLOW])]
    if len(zdania) > 1:
        najdluzsze = max(zdania[1:], key=len)
        frazy.append(" ".join(najdluzsze[:MAKS_FRAZA_SLOW]))
    elif len(zdania[0]) >= MAKS_FRAZA_SLOW + 3:
        frazy.append(" ".join(zdania[0][MAKS_FRAZA_SLOW:2 * MAKS_FRAZA_SLOW]))
    return [f for i, f in enumerate(frazy) if f not in frazy[:i]][:ile]


def zapytania(kategoria: str, opis: str) -> list:
    """Lista (zakres, zapytanie) w kolejności ważności, bez powtórzeń, najwyżej MAKS_ZAPYTAN."""
    przepisy_kategorii, orzecznictwo_kategorii = TABELA_KATEGORII.get(kategoria, TABELA_KATEGORII["inne"])
    frazy = frazy_z_opisu(opis)
    kolejnosc = ([("przepisy", a) for a in artykuly_z_opisu(opis)] + [("przepisy", f) for f in frazy[:1]]
                 + [("przepisy", p) for p in przepisy_kategorii[:2]]
                 + [("orzecznictwo", f) for f in frazy[:2]] + [("orzecznictwo", o) for o in orzecznictwo_kategorii[:1]])
    wynik = []
    for pozycja in kolejnosc:
        if pozycja not in wynik:
            wynik.append(pozycja)
    return wynik[:MAKS_ZAPYTAN]


def _tekst(wartosc, limit: int) -> str:
    tekst = " ".join(str(wartosc if wartosc is not None else "").split())
    return tekst if len(tekst) <= limit else tekst[:limit - 1].rstrip() + "…"


def _przepis(w: dict) -> dict | None:
    akt, numer = _tekst(w.get("akt_skrot") or w.get("akt"), 40), _tekst(w.get("numer"), 20)
    oznaczenie = _tekst(w.get("oznaczenie") or (f"art. {numer} {akt}".strip() if numer else akt), 120)
    tresc = _tekst(w.get("tresc") or w.get("migawka"), MAKS_TRESC)
    return {"oznaczenie": oznaczenie, "akt": akt, "numer": numer, "tresc": tresc} if oznaczenie and tresc else None


def _orzeczenie(w: dict) -> dict | None:
    sygnatura = _tekst(w.get("sygnatura"), 60)
    if not sygnatura:
        return None
    return {"sygnatura": sygnatura, "sad": _tekst(w.get("sad") or w.get("sad_typ"), 100),
            "data": _tekst(w.get("data_wyroku") or w.get("data"), 10), "teza": _tekst(w.get("teza") or w.get("migawka"), MAKS_TEZA)}


def _klucz(tekst: str) -> str:
    return re.sub(r"\s+", "", tekst).casefold()


def _scal(plan: list, wyniki: dict) -> tuple:
    """Przepisy P1.. i orzeczenia O1.. z odpowiedzi w kolejności planu, bez powtórzeń i ponad limity."""
    przepisy, orzeczenia, widziane = [], [], set()
    for i, (zakres, _) in enumerate(plan):
        for w in wyniki.get(i, ("", []))[1]:
            if zakres == "przepisy":
                p = _przepis(w)
                klucz = ("p", _klucz((p["akt"] + p["numer"]) if p and p["numer"] else (p or {}).get("oznaczenie", "")))
                if p and klucz not in widziane and len(przepisy) < MAKS_PRZEPISOW:
                    widziane.add(klucz)
                    przepisy.append({"id": f"P{len(przepisy) + 1}", **p})
            else:
                o = _orzeczenie(w)
                klucz = ("o", _klucz(o["sygnatura"])) if o else None
                if o and klucz not in widziane and len(orzeczenia) < MAKS_ORZECZEN:
                    widziane.add(klucz)
                    orzeczenia.append({"id": f"O{len(orzeczenia) + 1}", **o})
    return przepisy, orzeczenia


def pobierz(kategoria: str, opis: str, wywolaj=None, termin_s: float = TERMIN_S, zegar=time.monotonic) -> dict:
    """Źródła sesji (kształt w opisie modułu). Nie zgłasza wyjątków sieciowych: braki trafiają do pola `brak`.
    `wywolaj` (domyślnie wywolaj_szukaj) podmieniają testy."""
    wywolaj = wywolaj or wywolaj_szukaj
    plan = zapytania(kategoria, opis)
    koniec = zegar() + termin_s
    przerwane = threading.Event()
    wyniki: dict = {}

    def zadanie(i: int, zakres: str, fraza: str):
        if przerwane.is_set():
            return i, "pominiete", []
        pozostalo = koniec - zegar()
        if pozostalo < 1.0:
            return i, "przekroczony_czas", []
        try:
            return i, "ok", wywolaj(fraza, zakres, LICZBA[zakres], min(LIMIT_WYWOLANIA_S, pozostalo))
        except BladLex as blad:
            if blad.kod in BLEDY_KONCZACE:
                przerwane.set()
            return i, blad.kod, []
        except Exception:  # noqa: BLE001 — błąd jednego zapytania nie przerywa sesji
            return i, "blad", []

    wykonawca = concurrent.futures.ThreadPoolExecutor(max_workers=ROWNOLEGLE)
    try:
        oczekujace = {wykonawca.submit(zadanie, i, z, f) for i, (z, f) in enumerate(plan)}
        while oczekujace:
            gotowe, oczekujace = concurrent.futures.wait(oczekujace, timeout=max(0.0, koniec - zegar()),
                                                         return_when=concurrent.futures.FIRST_COMPLETED)
            for p in gotowe:
                i, wynik, lista = p.result()
                wyniki[i] = (wynik, lista)
            if not gotowe:
                break
    finally:
        wykonawca.shutdown(wait=False, cancel_futures=True)

    zapisane = []
    brak = []
    for i, (zakres, fraza) in enumerate(plan):
        wynik = wyniki.get(i, ("przekroczony_czas", []))[0]
        zapisane.append({"zakres": zakres, "zapytanie": fraza, "wynik": wynik if wynik != "ok" else ("ok" if wyniki[i][1] else "pusty")})
        if wynik not in ("ok", "pominiete") and wynik not in brak:
            brak.append(wynik)
    przepisy, orzeczenia = _scal(plan, wyniki)
    if any(wynik[0] in BLEDY_KONCZACE for wynik in wyniki.values()):
        # 503 bazy (albo brak proxy) = sesja bez źródeł (plan § 2.4): częściowe trafienia nie zostają, bo zbiór bez części
        # zapytań byłby losowy, a model dostaje jednoznaczną informację, że źródeł brak.
        przepisy, orzeczenia = [], []
    if not przepisy:
        brak.append("brak_przepisow")
    if not orzeczenia:
        brak.append("brak_orzeczen")
    return {"wersja": WERSJA, "zapytania": zapisane, "przepisy": przepisy, "orzeczenia": orzeczenia, "brak": brak}
