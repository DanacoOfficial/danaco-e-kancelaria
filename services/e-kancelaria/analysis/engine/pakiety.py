# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Zakres pakietów i dodatków e-kancelaria.app w engine analizy (od 07.10.2026).

Jedno źródło prawdy po stronie engine: co wynik danego pakietu ma zawierać,
które moduły plugin uruchomić, czy pakiet ma drugi przebieg i priorytet.
Treść elementów odpowiada ofercie (cennik, kreator, „Jak to działa”).
Moduł nie importuje serwera — testy liczą go bez CLI.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

import sprawa as naglowek

PLANY = ("basic", "standard", "pro", "enterprise", "pakiet-sprawy", "konsultacja-ekspercka")
DODATKI = ("lex-boost", "lex-boost-plus")
# Zamówienia dokupione do zakończonej sprawy (link w mailu z wynikiem).
DOKUPIENIA = ("rozbudowa-analizy", "lex-boost", "lex-boost-plus")

# Dodatki dostępne dla pakietu („Dostępny dla” w cenniku).
DODATKI_PLANU = {
    "basic": ("lex-boost",),
    "standard": ("lex-boost", "lex-boost-plus"),
    "pro": ("lex-boost", "lex-boost-plus"),
    "enterprise": ("lex-boost-plus",),
    "pakiet-sprawy": ("lex-boost-plus",),
    "konsultacja-ekspercka": (),
}

PRIORYTETOWE = ("pakiet-sprawy", "konsultacja-ekspercka")

PRZEBIEGI = (
    "Przebieg 1 — Inwentaryzacja i klasyfikacja",
    "Przebieg 2 — Ekstrakcja twardych danych",
    "Przebieg 3 — Weryfikacja krzyżowa",
)
WARSTWY_7 = (
    "W1 Formalności i dopuszczalność",
    "W2 Czynności procesowe",
    "W3 Materiał dowodowy",
    "W4 Ustalenia faktyczne",
    "W5 Wykładnia prawa",
    "W6 Nieoczywiste kierunki ataku",
    "W7 Proporcjonalność i spójność",
)
# Mapa sprawy na salę sądową: czternaście sekcji mapy plugin (MAPA SPRAWY,
# generowanie_artefaktow.py) i siedem sekcji pracy na rozprawie.
SEKCJE_MAPY = (
    "Nagłówek sprawy",
    "Oś główna sporu",
    "Dokumenty centralne",
    "Dokumenty wspierające i dowody",
    "Fakty główne (ustalone)",
    "Fakty wspierające",
    "Tezy procesowe",
    "Argumenty główne",
    "Kontrargumenty przeciwnika i odpowiedzi",
    "Ścieżki rozstrzygające",
    "Ryzyka",
    "Strategia rekomendowana",
    "Braki do uzupełnienia",
    "Załączniki planowane do pisma",
    "Oś chronologiczna zdarzeń",
    "Terminy procesowe",
    "Wnioski dowodowe i kolejność dowodów",
    "Linia orzecznicza",
    "Scenariusze pytań sędziego",
    "Prognoza wyniku",
    "Plan wystąpienia na rozprawie",
)
assert len(SEKCJE_MAPY) == 21


@dataclass(frozen=True)
class Element:
    """Element wyniku obiecany w ofercie: instrukcja dla modelu i warunek kontroli."""
    klucz: str
    instrukcja: str
    warstwa: str = ""          # nazwa warstwy w `layers`, którą element musi dać
    min_pozycji: int = 1


E = {e.klucz: e for e in (
    Element("naglowek", naglowek.INSTRUKCJA_NAGLOWKA),
    Element("przebiegi", "Analizę prowadzisz w trzech przebiegach (inwentaryzacja i klasyfikacja; ekstrakcja twardych danych; "
            "weryfikacja krzyżowa). Warstwa „Trzy przebiegi analizy” ma trzy pozycje zaczynające się od: "
            + "; ".join(f"„{p}:”" for p in PRZEBIEGI) + ".", "Trzy przebiegi analizy", 3),
    Element("diagnostyka", "Warstwa „Diagnostyka 7 warstw” ma siedem pozycji, każda zaczyna się od nazwy warstwy: "
            + "; ".join(f"„{w}:”" for w in WARSTWY_7) + ".", "Diagnostyka 7 warstw", 7),
    Element("cytaty", "W opisie każdego ustalenia przytaczasz w cudzysłowie fragment materiału klienta, na którym się opiera, "
            "ze wskazaniem miejsca (dokument i strona albo pytanie formularza)."),
    Element("chronologia", "Warstwa „Oś chronologiczna” — zdarzenia w kolejności dat, format „data — zdarzenie”.",
            "Oś chronologiczna", 1),
    Element("podstawy", "Warstwa „Podstawa prawna” — artykuły KC / KPC / KK / KPA i ustaw szczególnych z brzmieniem z bazy LEX.",
            "Podstawa prawna", 1),
    Element("rekomendacja", "Pole `action` — konkretna rekomendacja pierwszego kroku z terminem."),
    Element("przemilczenia", "Warstwa „Przemilczenia” — czego dokumenty i stanowisko strony przeciwnej nie mówią, a co ma znaczenie procesowe.",
            "Przemilczenia", 1),
    Element("twarde_dane", "Warstwa „Zestawienie twardych danych” — kwoty, daty, terminy, zobowiązania z przypisaniem do strony.",
            "Zestawienie twardych danych", 1),
    Element("niespojnosci", "Warstwa „Rejestr niespójności” — sprzeczności i luki do wykorzystania w piśmie, każda z miejscem w materiale.",
            "Rejestr niespójności", 1),
    Element("dekonstrukcja", "Warstwa „Dekonstrukcja stanowiska strony przeciwnej” — teza przeciwnika, jej słabość, odpowiedź.",
            "Dekonstrukcja stanowiska strony przeciwnej", 1),
    Element("warianty", "Warstwa „Warianty strategii A / B / C” — dokładnie trzy pozycje zaczynające się od „A:”, „B:”, „C:”, "
            "każda z oceną szans (wysokie / średnie / niskie) i uzasadnieniem.", "Warianty strategii A / B / C", 3),
    Element("ofensywne_zarys", "Warstwa „Środki ofensywne i roszczenia uboczne” — zarys: roszczenia wzajemne, zarzuty, wnioski incydentalne.",
            "Środki ofensywne i roszczenia uboczne", 1),
    Element("pismo", "Pole `pismo` — kompletne pismo procesowe gotowe do złożenia: `rodzaj`, `petitum`, `uzasadnienie` "
            "z wnioskami dowodowymi, `podpis_section`; w piśmie oznaczenie właściwego sądu."),
    Element("argumenty", "Warstwa „Argumenty procesowe” — kompletny zestaw argumentów do pisma, każdy z podstawą prawną.",
            "Argumenty procesowe", 1),
    Element("wlasciwy_sad", "Warstwa „Właściwy sąd” — sąd właściwy rzeczowo i miejscowo z podstawą prawną.", "Właściwy sąd", 1),
    Element("orzecznictwo", "Orzecznictwo SN i sądów apelacyjnych z sygnaturami: pole `rulings` z każdym orzeczeniem potwierdzonym "
            "narzędziami lex_* (szukaj od strony każdego kluczowego przepisu; cel co najmniej trzy orzeczenia)."),
    Element("linia", "Warstwa „Linia orzecznicza” — kierunek orzecznictwa w podobnych sprawach: sygnatury, teza, czy linia sprzyja klientowi.",
            "Linia orzecznicza", 1),
    Element("doktryna", "Warstwa „Doktryna i dokumentacja prawna” — stanowiska komentarzy z bazy LEX (lex_komentarz) do kluczowych przepisów.",
            "Doktryna i dokumentacja prawna", 1),
    Element("ofensywne_pelne", "Warstwa „Środki ofensywne i roszczenia uboczne” — pełne: każdy środek z podstawą prawną, terminem i ryzykiem.",
            "Środki ofensywne i roszczenia uboczne", 2),
    Element("dekonstrukcja_poglebiona", "Dekonstrukcja stanowiska przeciwnika pogłębiona: każdy argument przeciwnika z kontrargumentem "
            "i orzeczeniem albo przepisem, który go podważa.", "Dekonstrukcja stanowiska strony przeciwnej", 2),
    Element("krzyzowa", "Analiza krzyżowa dokumentów: zestawiasz twierdzenia między dokumentami (do trzech dokumentów) i wskazujesz "
            "sprzeczności w warstwie „Rejestr niespójności”."),
    Element("pytania_sedziego", "Warstwa „Scenariusze pytań sędziego” — pytania, które sąd prawdopodobnie zada klientowi, każde "
            "z sugerowaną odpowiedzią („pytanie — odpowiedź”).", "Scenariusze pytań sędziego", 3),
    Element("prognoza", "Warstwa „Prognoza prawdopodobnego wyniku” — najbardziej prawdopodobne rozstrzygnięcie i warunki, od których zależy.",
            "Prognoza prawdopodobnego wyniku", 1),
    Element("mapa", "Pole `mapa_sprawy` — obiekt {\"sekcje\": [...]} z DOKŁADNIE 21 sekcjami w tej kolejności: "
            + "; ".join(f"{i}. {s}" for i, s in enumerate(SEKCJE_MAPY, 1))
            + ". Każda sekcja: {\"numer\", \"tytul\", \"pozycje\": [teksty]}; sekcja bez danych dostaje pozycję „brak w materiale — do uzupełnienia: …”."),
    Element("karta", "Pole `karta_kontrolna` — lista czynności teczki: {\"czynnosc\", \"termin\", \"podstawa\", \"status\"} "
            "(status: do wykonania / wykonane / brak danych), najpierw czynności z terminem."),
    Element("taktyka", "Warstwa „Taktyka na sali” — co mówić, czego unikać, jak reagować na wnioski przeciwnika.", "Taktyka na sali", 2),
    Element("kolejnosc_dowodow", "Warstwa „Kolejność dowodów i zeznań” — w jakiej kolejności zgłaszać dowody i przesłuchania i dlaczego.",
            "Kolejność dowodów i zeznań", 1),
    Element("rozbudowa", "Warstwa „Rozbudowa — zmiany względem poprzedniej analizy” — co nowe informacje zmieniają we wnioskach, "
            "strategii i terminach; pozostałe pola zawierają pełny, zaktualizowany wynik.",
            "Rozbudowa — zmiany względem poprzedniej analizy", 1),
)}

# Nagłówek sprawy (`sprawa`) wchodzi do KAŻDEGO pakietu: pisma i raport PDF biorą z niego sąd,
# sygnaturę, strony i termin (od 07.10.2026).
PODSTAWA = ("naglowek", "przebiegi", "diagnostyka", "cytaty", "chronologia", "podstawy", "rekomendacja")
STANDARD = PODSTAWA + ("przemilczenia", "twarde_dane", "niespojnosci", "dekonstrukcja", "warianty", "ofensywne_zarys")
PRO = STANDARD + ("pismo", "argumenty", "wlasciwy_sad")
# Wersja pełna zastępuje zarys tej samej warstwy (enterprise i Pakiet Sprawy).
ZASTEPUJE = {"ofensywne_pelne": "ofensywne_zarys", "dekonstrukcja_poglebiona": "dekonstrukcja"}


def _zloz(*czesci) -> tuple:
    elementy = list(dict.fromkeys(k for c in czesci for k in c))
    return tuple(k for k in elementy if k not in {ZASTEPUJE[z] for z in elementy if z in ZASTEPUJE})


ENTERPRISE = _zloz(STANDARD, ("orzecznictwo", "linia", "doktryna", "ofensywne_pelne", "dekonstrukcja_poglebiona"))
PAKIET_SPRAWY = _zloz(PRO, ENTERPRISE, ("krzyzowa", "pytania_sedziego", "prognoza", "mapa", "karta"))

ELEMENTY_PLANU = {
    "basic": PODSTAWA,
    "standard": STANDARD,
    "pro": PRO,
    "enterprise": ENTERPRISE,
    "pakiet-sprawy": PAKIET_SPRAWY,
    "konsultacja-ekspercka": PAKIET_SPRAWY,
}
# Lex Boost+ zawiera Lex Boost; obydwa dają drugi przebieg (Zakres.drugi_przebieg).
ELEMENTY_DODATKU = {
    "lex-boost": ("orzecznictwo",),
    "lex-boost-plus": ("orzecznictwo", "pytania_sedziego", "taktyka", "kolejnosc_dowodow"),
}
# „Drugi przebieg analizy (głębsza pewność)” jest w pakiecie Gotowe pismo i w pakietach,
# które zawierają „Wszystko z Gotowego pisma”.
PLANY_Z_DRUGIM_PRZEBIEGIEM = ("pro", "pakiet-sprawy", "konsultacja-ekspercka")


@dataclass
class Zakres:
    plan: str
    dodatki: tuple
    elementy: tuple
    drugi_przebieg: bool
    orzecznictwo_rozszerzone: bool
    glebokosc_max: bool
    priorytet: bool
    z_pismem: bool
    z_contra: bool
    z_strategia: bool
    rozbudowa: bool = False
    konsultacja: bool = False
    uwagi: list = field(default_factory=list)


def normalizuj_plan(plan: str) -> str:
    plan = (plan or "basic").strip()
    return plan if plan in PLANY else "basic"


def dozwolone_dodatki(plan: str, dodatki) -> tuple:
    """Dodatki z zamówienia ograniczone do dostępnych dla pakietu (cennik)."""
    wolno = DODATKI_PLANU.get(normalizuj_plan(plan), ())
    return tuple(d for d in dict.fromkeys(dodatki or ()) if d in wolno)


def zakres(dane: dict) -> Zakres:
    """Zakres biegu ze zlecenia Workera: plan, dodatki, ewentualnie zamówienie dokupione."""
    rodzic = dane.get("rodzic") if isinstance(dane.get("rodzic"), dict) else None
    plan_zlecenia = str(dane.get("plan") or "basic")
    rozbudowa = False
    if rodzic and plan_zlecenia in DOKUPIENIA:
        # Zamówienie z linku w mailu: zakres pakietu sprawy macierzystej,
        # dodatek dokupiony albo rozbudowa analizy.
        plan = normalizuj_plan(rodzic.get("plan"))
        dodatki = tuple(rodzic.get("dodatki") or ())
        if plan_zlecenia == "rozbudowa-analizy":
            rozbudowa = True
        else:
            dodatki = dodatki + (plan_zlecenia,)
    else:
        plan = normalizuj_plan(plan_zlecenia)
        dodatki = tuple(dane.get("dodatki") or ())
    dodatki = dozwolone_dodatki(plan, dodatki)
    if "lex-boost-plus" in dodatki and "lex-boost" not in dodatki:
        dodatki = dodatki + ("lex-boost",)
    elementy = list(_zloz(ELEMENTY_PLANU[plan], *(ELEMENTY_DODATKU.get(d, ()) for d in dodatki)))
    if rozbudowa:
        elementy.append("rozbudowa")
    return Zakres(
        plan=plan,
        dodatki=dodatki,
        elementy=tuple(elementy),
        drugi_przebieg=plan in PLANY_Z_DRUGIM_PRZEBIEGIEM or bool(dodatki),
        orzecznictwo_rozszerzone=bool(dodatki),
        glebokosc_max="lex-boost-plus" in dodatki,
        priorytet=plan in PRIORYTETOWE and not rozbudowa,
        z_pismem="pismo" in elementy,
        z_contra=bool({"dekonstrukcja", "dekonstrukcja_poglebiona"} & set(elementy)),
        z_strategia=plan != "basic",
        rozbudowa=rozbudowa,
        konsultacja=plan == "konsultacja-ekspercka",
    )


def polecenie_zakresu(z: Zakres) -> list:
    """Sekcja polecenia: elementy wyniku obowiązkowe dla zamówionego pakietu."""
    wiersze = [f"ZAKRES PAKIETU {z.plan}" + (f" + {', '.join(z.dodatki)}" if z.dodatki else "")
               + " — KAŻDY element jest obowiązkowy, wynik bez niego jest niekompletny:"]
    wiersze += [f"- {E[k].instrukcja}" for k in z.elementy]
    if not z.z_pismem:
        wiersze.append("- Pole `pismo` ma wartość null (pismo nie wchodzi w zakres pakietu).")
    # Elementy spoza zakresu też kosztują czas odpowiedzi (staging 07.10.2026: mapa i karta w pakiecie basic).
    if "mapa" not in z.elementy:
        wiersze.append("- Pole `mapa_sprawy` ma wartość null (mapa sprawy nie wchodzi w zakres pakietu).")
    if "karta" not in z.elementy:
        wiersze.append("- Pole `karta_kontrolna` ma wartość null (karta kontrolna nie wchodzi w zakres pakietu).")
    if z.glebokosc_max:
        wiersze.append("- Analiza na najwyższej głębokości: każdy wątek doprowadzasz do końca, bez skrótów.")
    return wiersze


def polecenie_drugiego_przebiegu(z: Zakres) -> list:
    wiersze = [
        "DRUGI, NIEZALEŻNY PRZEBIEG ANALIZY. Analizujesz sprawę od zera, niezależnie od innych przebiegów.",
        "Cel: ujawnić ustalenia, argumenty procesowe i orzeczenia, które łatwo pominąć; zweryfikować podstawy prawne narzędziami lex_*.",
        "Zwracasz JSON zgodny ze schematem: findings (minimum 3), action, layers (Podstawa prawna, Orzecznictwo, Argumenty procesowe), rulings; pismo null.",
    ]
    if z.orzecznictwo_rozszerzone:
        wiersze.append("Orzecznictwo rozszerzone: szukasz w szerszym zakresie czasowym (także starsze uchwały i wyroki SN, linie utrwalone), "
                       "od strony każdego kluczowego przepisu; cel co najmniej pięć orzeczeń potwierdzonych narzędziami.")
    return wiersze


def _pasuje(nazwa, warstwa: str) -> bool:
    """Nazwa warstwy z wyniku a nazwa z zakresu: równe po normalizacji albo ze wspólnym
    początkiem (model skraca, np. „Dekonstrukcja stanowiska przeciwnika”)."""
    n, w = _klucz(nazwa), _klucz(warstwa)
    dl = min(18, len(w))
    return n == w or (len(n) >= dl and n[:dl] == w[:dl])


def _warstwa(wynik: dict, nazwa: str):
    for w in wynik.get("layers") or []:
        if isinstance(w, dict) and _pasuje(w.get("name"), nazwa):
            return w
    return None


def _klucz(tekst) -> str:
    return re.sub(r"[^a-ząćęłńóśźż0-9]", "", str(tekst or "").lower())


def braki(wynik: dict, z: Zakres) -> list:
    """Elementy zakresu, których wynik nie zawiera (klucze z E)."""
    brak = []
    for k in z.elementy:
        e = E[k]
        if e.warstwa:
            w = _warstwa(wynik, e.warstwa)
            pozycje = [p for p in (w or {}).get("items") or [] if str(p).strip()]
            if len(pozycje) < e.min_pozycji:
                brak.append(k)
        elif k == "pismo":
            p = wynik.get("pismo")
            if not (isinstance(p, dict) and str(p.get("petitum") or "").strip() and str(p.get("uzasadnienie") or "").strip()):
                brak.append(k)
        elif k == "mapa":
            if not mapa_kompletna(wynik.get("mapa_sprawy")):
                brak.append(k)
        elif k == "karta":
            karta = wynik.get("karta_kontrolna")
            if not (isinstance(karta, list) and any(isinstance(c, dict) and c.get("czynnosc") for c in karta)):
                brak.append(k)
        elif k == "orzecznictwo":
            if not [r for r in wynik.get("rulings") or [] if isinstance(r, dict) and str(r.get("signature") or "").strip()]:
                brak.append(k)
        elif k == "rekomendacja":
            a = wynik.get("action")
            if not (isinstance(a, dict) and str(a.get("title") or "").strip()):
                brak.append(k)
        elif k == "naglowek":
            if not naglowek.kompletny_naglowek(wynik.get("sprawa")):
                brak.append(k)
    return brak


# Bieg priorytetowy („wynik do 5 minut”): wynik dzielony na części liczone naraz.
# Czas biegu wyznacza długość odpowiedzi modelu, więc obszerne elementy (warstwy,
# pismo, mapa 21 sekcji) idą osobno. Pierwsza część daje ustalenia — podstawę wyniku.
CZESCI_PRIORYTETU = (
    ("ustalenia", ("naglowek", "cytaty", "podstawy", "rekomendacja", "orzecznictwo", "rozbudowa")),
    ("linia", ("linia", "doktryna")),
    ("warstwy-a", ("przebiegi", "diagnostyka", "chronologia", "twarde_dane", "krzyzowa")),
    ("warstwy-b", ("przemilczenia", "niespojnosci", "warianty", "ofensywne_zarys", "ofensywne_pelne",
                   "dekonstrukcja", "dekonstrukcja_poglebiona")),
    ("pismo", ("pismo", "argumenty", "wlasciwy_sad")),
    ("sala", ("pytania_sedziego", "taktyka", "kolejnosc_dowodow", "prognoza", "karta")),
    ("mapa-1", ("mapa",)),
    ("mapa-2", ("mapa",)),
    ("mapa-3", ("mapa",)),
)
SEKCJE_CZESCI_MAPY = {"mapa-1": range(1, 8), "mapa-2": range(8, 15), "mapa-3": range(15, 22)}


def podzial_priorytetu(z: "Zakres") -> list:
    """Części biegu priorytetowego dla zakresu: [(nazwa, elementy)], bez części pustych.
    Element spoza podziału trafia do części „ustalenia”."""
    czesci = [(n, tuple(k for k in el if k in z.elementy)) for n, el in CZESCI_PRIORYTETU]
    objete = {k for _, el in czesci for k in el}
    reszta = tuple(k for k in z.elementy if k not in objete)
    czesci[0] = (czesci[0][0], czesci[0][1] + reszta)
    return [(n, el) for n, el in czesci if el or n == "ustalenia"]


def instrukcja_czesci_mapy(nazwa: str) -> str:
    numery = SEKCJE_CZESCI_MAPY[nazwa]
    sekcje = "; ".join(f"{i}. {SEKCJE_MAPY[i - 1]}" for i in numery)
    return (f"Pole `mapa_sprawy` — obiekt {{\"sekcje\": [...]}} z sekcjami mapy sprawy nr {numery[0]}–{numery[-1]} "
            f"(z 21), dokładnie w tej kolejności: {sekcje}. Każda sekcja: {{\"numer\", \"tytul\", \"pozycje\": [teksty]}}; "
            "sekcja bez danych dostaje pozycję „brak w materiale — do uzupełnienia: …”.")


def scal_mapy(*mapy) -> dict | None:
    sekcje = [s for m in mapy if isinstance(m, dict) for s in m.get("sekcje") or [] if isinstance(s, dict)]
    return uporzadkuj_mape({"sekcje": sekcje}) if sekcje else None


def mapa_kompletna(mapa) -> bool:
    sekcje = (mapa or {}).get("sekcje") if isinstance(mapa, dict) else None
    if not isinstance(sekcje, list) or len(sekcje) != len(SEKCJE_MAPY):
        return False
    return all(isinstance(s, dict) and [p for p in s.get("pozycje") or [] if str(p).strip()] for s in sekcje)


def uporzadkuj_mape(mapa) -> dict | None:
    """Mapa w kolejności 21 sekcji oferty; tytuły i numery z katalogu, treść z wyniku
    (dopasowanie po tytule, potem po numerze sekcji)."""
    sekcje = (mapa or {}).get("sekcje") if isinstance(mapa, dict) else None
    if not isinstance(sekcje, list):
        return None
    po_tytule = {_klucz(s.get("tytul")): s for s in sekcje if isinstance(s, dict)}
    po_numerze = {s.get("numer"): s for s in sekcje if isinstance(s, dict) and isinstance(s.get("numer"), int)}
    wynik = []
    for i, tytul in enumerate(SEKCJE_MAPY, 1):
        s = po_tytule.get(_klucz(tytul)) or po_numerze.get(i)
        pozycje = [str(p).strip() for p in (s or {}).get("pozycje") or [] if str(p).strip()]
        wynik.append({"numer": i, "tytul": tytul, "pozycje": pozycje})
    return {"sekcje": wynik}


def _podstawa_klucz(tekst) -> str:
    """Klucz porównania podstaw prawnych: numery artykułów i skrót aktu."""
    t = str(tekst or "").lower()
    arty = re.findall(r"art\.?\s*(\d+[a-z]?)", t)
    akt = re.findall(r"\b(kc|kpc|kk|kpk|kpa|kp|krio|ppsa|kw)\b", t)
    return "|".join(sorted(set(arty))) + "/" + "|".join(sorted(set(akt)))


def scal_przebiegi(pierwszy: dict, drugi: dict | None) -> dict:
    """Wynik z dwóch niezależnych przebiegów: ustalenia potwierdzone w obu,
    ustalenia i orzeczenia dodane przez drugi przebieg, rozbieżności do weryfikacji."""
    wynik = dict(pierwszy)
    if not isinstance(drugi, dict):
        return wynik
    f1 = [f for f in pierwszy.get("findings") or [] if isinstance(f, dict)]
    f2 = [f for f in drugi.get("findings") or [] if isinstance(f, dict)]
    # Podstawa bez numeru artykułu ani skrótu aktu daje pusty klucz „/” — taki nie potwierdza żadnego ustalenia.
    klucze1 = {_podstawa_klucz(f.get("legalBasis")) for f in f1} - {"/"}
    klucze2 = {_podstawa_klucz(g.get("legalBasis")) for g in f2} - {"/"}
    potwierdzone = [f for f in f1 if _podstawa_klucz(f.get("legalBasis")) in klucze2]
    nowe = [f for f in f2 if _podstawa_klucz(f.get("legalBasis")) not in klucze1]
    numer = len(f1)
    dodane = []
    for f in nowe:
        numer += 1
        dodane.append({**f, "number": _rzymska(numer)})
    wynik["findings"] = f1 + dodane

    sygnatury = {_klucz(r.get("signature")) for r in pierwszy.get("rulings") or [] if isinstance(r, dict)}
    nowe_orz = [r for r in drugi.get("rulings") or [] if isinstance(r, dict) and _klucz(r.get("signature")) not in sygnatury]
    wspolne_orz = [r for r in drugi.get("rulings") or [] if isinstance(r, dict) and _klucz(r.get("signature")) in sygnatury]
    wynik["rulings"] = list(pierwszy.get("rulings") or []) + nowe_orz

    pozycje = []
    for f in potwierdzone:
        pozycje.append(f"Potwierdzone w obu przebiegach: {f.get('legalBasis')} — {str(f.get('description') or '')[:200]}")
    for r in wspolne_orz:
        pozycje.append(f"Orzeczenie potwierdzone w obu przebiegach: {r.get('signature')}")
    for f in dodane:
        pozycje.append(f"Ustalenie dodatkowe z drugiego przebiegu ({f['number']}): {f.get('legalBasis')} — {str(f.get('description') or '')[:200]}")
    for r in nowe_orz:
        pozycje.append(f"Orzeczenie dodatkowe z drugiego przebiegu: {r.get('signature')} — {str(r.get('relevance') or '')[:160]}")
    niepotwierdzone = [f for f in f1 if f not in potwierdzone]
    for f in niepotwierdzone:
        pozycje.append(f"Ustalenie pierwszego przebiegu bez potwierdzenia w drugim — do weryfikacji z pełnomocnikiem: {f.get('legalBasis')}")
    a2 = drugi.get("action") if isinstance(drugi.get("action"), dict) else {}
    a1 = pierwszy.get("action") if isinstance(pierwszy.get("action"), dict) else {}
    if a2.get("title") and _klucz(a2.get("title")) != _klucz(a1.get("title")):
        pozycje.append(f"Drugi przebieg wskazuje także czynność: {a2.get('title')}")
    argumenty2 = _warstwa(drugi, "Argumenty procesowe")
    for p in (argumenty2 or {}).get("items") or []:
        pozycje.append(f"Argument procesowy z drugiego przebiegu: {p}")
    if not pozycje:
        pozycje.append("Drugi przebieg nie wniósł rozbieżności ani ustaleń dodatkowych.")
    warstwy = [w for w in pierwszy.get("layers") or [] if _klucz((w or {}).get("name")) != _klucz(NAZWA_DRUGIEGO)]
    wynik["layers"] = warstwy + [{"name": NAZWA_DRUGIEGO, "items": pozycje}]
    return wynik


NAZWA_DRUGIEGO = "Drugi przebieg — weryfikacja i uzupełnienie"


def _rzymska(n: int) -> str:
    wartosci = ((1000, "M"), (900, "CM"), (500, "D"), (400, "CD"), (100, "C"), (90, "XC"),
                (50, "L"), (40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I"))
    wynik = ""
    for w, s in wartosci:
        while n >= w:
            wynik += s
            n -= w
    return wynik


def uzupelnij(wynik: dict, dodatek: dict, brakujace: list) -> dict:
    """Dokłada do wyniku tylko brakujące elementy z biegu uzupełniającego."""
    wynik = dict(wynik)
    warstwy = list(wynik.get("layers") or [])
    for k in brakujace:
        e = E[k]
        if e.warstwa:
            nowa = _warstwa(dodatek, e.warstwa)
            if nowa:
                warstwy = [w for w in warstwy if not _pasuje((w or {}).get("name"), e.warstwa)] + [nowa]
        elif k == "pismo" and isinstance(dodatek.get("pismo"), dict):
            wynik["pismo"] = dodatek["pismo"]
        elif k == "mapa" and dodatek.get("mapa_sprawy"):
            wynik["mapa_sprawy"] = dodatek["mapa_sprawy"]
        elif k == "karta" and isinstance(dodatek.get("karta_kontrolna"), list):
            wynik["karta_kontrolna"] = dodatek["karta_kontrolna"]
        elif k == "rekomendacja" and isinstance(dodatek.get("action"), dict):
            wynik["action"] = dodatek["action"]
        elif k == "naglowek" and isinstance(dodatek.get("sprawa"), dict):
            wynik["sprawa"] = dodatek["sprawa"]
    wynik["layers"] = warstwy
    if "orzecznictwo" in brakujace and dodatek.get("rulings"):
        znane = {_klucz(r.get("signature")) for r in wynik.get("rulings") or [] if isinstance(r, dict)}
        wynik["rulings"] = list(wynik.get("rulings") or []) + [
            r for r in dodatek["rulings"] if isinstance(r, dict) and _klucz(r.get("signature")) not in znane]
    return wynik


# Pismo w biegu pełnym (od 08.10.2026): model zapisuje projekt w draft.json, który przechodzi DanacoDraft
# i DanacoAudit, a engine składa z niego pole `pismo` w postaci czytanej przez generator PDF
# (services/e-kancelaria/pdf-generator/rozbior.py). Przepisywanie pisma do wyniku końcowego kosztowało minuty biegu.
_RZYMSKIE = ("I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV",
             "XVI", "XVII", "XVIII", "XIX", "XX")
_NUMER_SEKCJI = re.compile(r"^\s*(?:[IVXLC]+|\d+)[.)]\s+")
_SYGNATURA_ROBOCZA = re.compile(r"^\s*EK\s+[0-9A-Z-]{4,}/\d{2}\s*$", re.I)


def _tekst(wartosc) -> str:
    if isinstance(wartosc, str):
        return wartosc.strip()
    if isinstance(wartosc, dict):
        return _tekst(wartosc.get("tresc") or wartosc.get("tekst") or "")
    if isinstance(wartosc, list):
        return "\n".join(t for t in (_tekst(x) for x in wartosc) if t)
    return "" if wartosc is None else str(wartosc).strip()


def _lista(wartosc) -> list:
    if isinstance(wartosc, list):
        return [t for t in (_tekst(x) for x in wartosc) if t]
    t = _tekst(wartosc)
    return [w.strip() for w in t.split("\n") if w.strip()] if t else []


def strona_z_materialu(linia: str, materialy: str | None) -> str:
    """Wiersz strony komparycji („Rola: nazwa, adres”): nazwa spoza materiału klienta staje się luką do uzupełnienia."""
    rola, dwukropek, dane = linia.partition(":")
    if materialy is None or not dwukropek or "[" in dane:
        return linia
    nazwa = dane.split(",")[0].strip()
    if not nazwa or naglowek._w_materiale(nazwa, materialy):
        return linia
    return f"{rola.strip()}: [imię i nazwisko albo nazwa], [adres]"


def pismo_z_draftu(draft, sprawa=None, materialy: str | None = None) -> dict | None:
    """Pole `pismo` wyniku z projektu DanacoDraft; None, gdy projekt nie ma petitum albo uzasadnienia.
    `materialy` (tekst materiału klienta) włącza kontrolę stron postępowania jak dla sygnatury."""
    if not isinstance(draft, dict):
        return None
    k = draft.get("komparycja") if isinstance(draft.get("komparycja"), dict) else {}
    sprawa = sprawa if isinstance(sprawa, dict) else {}
    wnioski = _lista(draft.get("petitum"))
    sekcje = [s for s in draft.get("uzasadnienie") or [] if isinstance(s, dict) and _tekst(s.get("tresc"))]
    if not wnioski or not sekcje:
        return None
    sygnatura = _tekst(k.get("sygnatura"))
    if not sygnatura or _SYGNATURA_ROBOCZA.match(sygnatura):
        sygnatura = _tekst(sprawa.get("sygnatura")) or "[sygnatura akt]"
    tytul = _tekst(k.get("oznaczenie_pisma")) or _tekst(draft.get("rodzaj")) or "PISMO PROCESOWE"
    sad = _tekst(k.get("oznaczenie_sadu"))
    wps = _tekst(k.get("wartosc_przedmiotu_sporu") or k.get("wartosc_przedmiotu_zaskarzenia"))
    komparycja = [_tekst(k.get("miejscowosc_data") or k.get("miejsce_i_data")) or "[miejscowość], dnia [data] r.", ""]
    komparycja += [w.strip() for w in re.split(r"\n", sad) if w.strip()] + ["", f"Sygn. akt: {sygnatura}", ""]
    komparycja += [strona_z_materialu(w.strip(), materialy) for w in _tekst(k.get("strony")).split("\n") if w.strip()]
    if wps:
        komparycja += ["", wps if re.match(r"(?i)warto", wps) else f"Wartość przedmiotu sporu: {wps}"]
    komparycja += ["", tytul.upper()]
    wstep = [] if re.match(r"(?i)\s*wnosz", wnioski[0]) else ["Wnoszę o:", ""]
    petitum = wstep + [f"{i}) {w}\n" for i, w in enumerate(wnioski, 1)]
    uzasadnienie = ["UZASADNIENIE", ""]
    for i, s in enumerate(sekcje):
        numer = _RZYMSKIE[i] if i < len(_RZYMSKIE) else str(i + 1)
        # Tytuł z DanacoDraft bywa już numerowany („I. Sprzeciw…”); bez tego generator PDF pokazywał „I. I. …”.
        tytul_sekcji = _NUMER_SEKCJI.sub("", _tekst(s.get("tytul"))) or "Uzasadnienie"
        uzasadnienie += [f"{numer}. {tytul_sekcji}", "", _tekst(s.get("tresc")), ""]
    zalaczniki = _lista(draft.get("zalaczniki"))
    pismo = {
        "rodzaj": _tekst(draft.get("rodzaj")) or tytul[:1].upper() + tytul[1:].lower(),
        "sad": sad.split("\n")[0].strip() if sad else None,
        "sygnatura": sygnatura,
        "komparycja": "\n".join(komparycja).strip(),
        "petitum": "\n".join(petitum).strip(),
        "uzasadnienie": "\n".join(uzasadnienie).strip(),
        "zalaczniki": "\n".join(["Załączniki:"] + [f"{i}. {z}" for i, z in enumerate(zalaczniki, 1)]) if zalaczniki else "",
        "podpis_section": _tekst(draft.get("podpis_section") or draft.get("podpis")),
    }
    dowody = _lista(draft.get("wnioski_dowodowe"))
    if dowody:
        pismo["wnioski_dowodowe"] = "\n".join(f"{i}. {d}" for i, d in enumerate(dowody, 1))
    return pismo
