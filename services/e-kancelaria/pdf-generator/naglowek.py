# -*- coding: utf-8 -*-
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Dane nagłówka sprawy dla pisma i raportu PDF.

Trzy źródła, od najpewniejszego: dane stron podane przez klienta (`dane_pisma`, z PESEL),
nagłówek sprawy z engine (`wynik.sprawa`, zweryfikowany w materiale klienta) i komparycja
napisana przez model w tekście pisma. Pole, którego żadne źródło nie zna, zostaje luką
w nawiasach kwadratowych — generator niczego nie zgaduje i nie zmienia wyglądu dokumentów."""
import re
import unicodedata
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone

from tresc import data_slownie, data_z, tekst

LIMIT_POLA = 400
# Opis terminu bez daty: tylko wypowiedzi o terminie („niezwłocznie”, „dwa tygodnie od …”, „14 dni od …”, „do …”),
# nie opis czynności („Wezwanie do zapłaty”).
RE_OPIS_TERMINU = re.compile(
    r"^(?:niezw[łl]ocznie|natychmiast|bezzw[łl]ocznie|(?:w terminie|przed up[łl]ywem|do up[łl]ywu|do)\s+\S.*|"
    r"(?:\d+|jeden|dwa|trzy|cztery|pi[ęe][ćc]|sze[śs][ćc]|siedem|osiem|dziewi[ęe][ćc]|dziesi[ęe][ćc])\s+"
    r"(?:dni|dzie[ńn]|tygodnie|tygodni|tydzie[ńn]|miesi[ąa]ce|miesi[ęe]cy|miesi[ąa]c|lata|lat|rok)\b.*)$", re.I)
RE_LUKA = re.compile(r"\[[^\]\n]*\]")
RE_PESEL = re.compile(r"^\d{11}$")
RE_DATA_NA_POCZATKU = re.compile(
    r"^(\d{4}-\d{2}-\d{2}|\d{1,2}[./-]\d{1,2}[./-]\d{4}|\d{1,2}\s+[a-ząćęłńóśźż]+\s+\d{4})", re.I)
TRESC_ZASTEPCZA = re.compile(
    r"\bdo uzupe[łl]nienia\b|\bbrak\b|\bnie podano\b|\bnieustalon|\bnieznan|\bwskazan\w*\s+(?:w|na)\b|\bz\s+nakazu\b|\bnale[żz]y\b|\bwymaga\b",
    re.I)

# Rdzenie nazw ról procesowych: (rdzeń, etykieta w komparycji, dopełniacz w uzupełnieniach „imię i nazwisko …”).
ROLE = (
    ("pozwan", "Pozwany", "pozwanego"), ("powod", "Powód", "powoda"), ("wnioskodaw", "Wnioskodawca", "wnioskodawcy"),
    ("uczestnik", "Uczestnik", "uczestnika"), ("apelujac", "Apelujący", "apelującego"), ("apelow", "Apelowany", "apelowanego"),
    ("wierzyciel", "Wierzyciel", "wierzyciela"), ("dluznik", "Dłużnik", "dłużnika"), ("skarzac", "Skarżący", "skarżącego"),
    ("oskarzon", "Oskarżony", "oskarżonego"), ("pokrzywdz", "Pokrzywdzony", "pokrzywdzonego"),
)
PRZECIWNE = {"pozwan": "Powód", "powod": "Pozwany", "wnioskodaw": "Uczestnik", "uczestnik": "Wnioskodawca",
             "apelujac": "Apelowany", "apelow": "Apelujący", "wierzyciel": "Dłużnik", "dluznik": "Wierzyciel"}


def dzisiaj():
    """Dzień składania dokumentu w Polsce (data pisma). Funkcja osobno, żeby testy mogły ją podmienić."""
    try:
        from zoneinfo import ZoneInfo
        return datetime.now(ZoneInfo("Europe/Warsaw")).date()
    except Exception:  # noqa: BLE001 — brak bazy stref czasowych: czas środkowoeuropejski letni/zimowy nie jest ważniejszy niż data
        return (datetime.now(timezone.utc) + timedelta(hours=2)).date()


def miejscowosc_z_adresu(adres):
    """Miejscowość z adresu zapisanego w jednej linii („ul. Długa 5, 00-001 Warszawa” → „Warszawa”)."""
    m = re.search(r"\b\d{2}-\d{3}\s+([^\W\d_][^,;\n]*)", adres or "", re.UNICODE)
    return m[1].strip() if m else ""


def adres_pelny(adres, kod, miejscowosc):
    """Adres w jednej linii z pól formularza: ulica i numer, potem „kod miejscowość” (bez dublowania kodu)."""
    miasto = " ".join(x for x in (kod, miejscowosc) if x and x not in (adres or ""))
    return ", ".join(x for x in (adres, miasto) if x)


def _bez_ogonkow(t):
    """Małe litery bez znaków diakrytycznych (także ł, której NFKD nie rozkłada)."""
    return unicodedata.normalize("NFKD", (t or "").replace("ł", "l").replace("Ł", "L")).encode("ascii", "ignore").decode().lower()


def czy_luka(t):
    return bool(RE_LUKA.search(t or ""))


def _pole(wartosc, limit=LIMIT_POLA):
    """Jedna linia tekstu z danych wejściowych; pusta, gdy to nie tekst albo treść zastępcza."""
    if not isinstance(wartosc, str):
        return ""
    t = " ".join(tekst(wartosc).split())[:limit]
    return "" if not t or czy_luka(t) else t


def rdzen_roli(rola):
    """Rdzeń roli procesowej („Pozwanego” → „pozwan”) albo pusty napis."""
    r = _bez_ogonkow(rola)
    return next((s for s, _, _ in ROLE if r.startswith(s)), "")


def etykieta_roli(rola):
    """Etykieta w mianowniku do komparycji: „pozwana” → „Pozwany”; nieznana rola → z wielkiej litery."""
    rdzen = rdzen_roli(rola)
    for s, etykieta, _ in ROLE:
        if s == rdzen:
            return etykieta
    t = _pole(rola, 40)
    return t[:1].upper() + t[1:] if t else ""


@dataclass
class Strona:
    rola: str = ""
    nazwa: str = ""
    adres: str = ""
    pesel: str = ""

    def znana(self):
        return bool(self.nazwa or self.adres or self.pesel)


@dataclass
class Naglowek:
    sad: str = ""
    wydzial: str = ""
    adres_sadu: str = ""
    sygnatura: str = ""
    termin: str = ""
    wps: str = ""
    rodzaj: str = ""
    miejscowosc: str = ""
    klient: Strona = field(default_factory=Strona)
    przeciwna: Strona = field(default_factory=Strona)

    def linie_sadu(self):
        if not self.sad:
            return []
        return [self.sad] + ([self.wydzial] if self.wydzial else []) + [self.adres_sadu or "[adres sądu]"]


def _strona(zrodlo, pola):
    z = zrodlo if isinstance(zrodlo, dict) else {}
    return {k: _pole(z.get(k)) for k in pola}


def zbierz(wynik, dane_pisma=None):
    """Nagłówek z `wynik.sprawa` i danych stron od klienta; dane klienta mają pierwszeństwo."""
    s = (wynik or {}).get("sprawa") if isinstance((wynik or {}).get("sprawa"), dict) else {}
    d = dane_pisma if isinstance(dane_pisma, dict) else {}
    h = Naglowek(
        sad=_pole(s.get("sad")), wydzial=_pole(s.get("wydzial")), adres_sadu=_pole(s.get("adres_sadu")),
        sygnatura=_pole(d.get("sygnatura")) or _pole(s.get("sygnatura")),
        termin=_pole(s.get("termin")), wps=_pole(s.get("wartosc_sporu")), rodzaj=_pole(s.get("rodzaj_postepowania")))
    sk, sp = _strona(s.get("strona_klienta"), ("rola", "nazwa", "adres")), _strona(s.get("strona_przeciwna"), ("rola", "nazwa", "adres"))
    kk = d.get("klient") if isinstance(d.get("klient"), dict) else {}
    pp = d.get("strona_przeciwna") if isinstance(d.get("strona_przeciwna"), dict) else {}
    pesel = kk.get("pesel") if isinstance(kk.get("pesel"), str) else ""
    miejscowosc = _pole(kk.get("miejscowosc"), 80)
    adres_klienta = adres_pelny(_pole(kk.get("adres")), _pole(kk.get("kod_pocztowy"), 10), miejscowosc)
    h.klient = Strona(rola=sk["rola"], nazwa=_pole(kk.get("imie_nazwisko")) or sk["nazwa"],
                      adres=adres_klienta or sk["adres"], pesel=pesel if RE_PESEL.match(pesel) else "")
    h.przeciwna = Strona(rola=sp["rola"], nazwa=_pole(pp.get("nazwa")) or sp["nazwa"], adres=_pole(pp.get("adres")) or sp["adres"])
    # Miejscowość pisma: z danych klienta, a gdy jej nie podał osobno — z jego adresu („00-001 Warszawa”).
    h.miejscowosc = miejscowosc or miejscowosc_z_adresu(h.klient.adres)
    if not isinstance((wynik or {}).get("sprawa"), dict) and isinstance(wynik, dict):
        # Wynik sprzed nagłówka sprawy: braki uzupełniamy z treści analizy.
        stary = z_tresci(wynik)
        h.sad, h.wydzial, h.adres_sadu = stary.sad, stary.wydzial, stary.adres_sadu
        h.sygnatura = h.sygnatura or stary.sygnatura
        h.wps = h.wps or stary.wps
        h.klient.rola = h.klient.rola or stary.klient.rola
    return h


# ── wyniki sprzed nagłówka sprawy ──────────────────────────────────────────

RE_SAD = re.compile(
    r"\b(Sąd (?:Rejonowy|Okręgowy|Apelacyjny)\b(?:\s+dla)?(?:\s+w)?\s+[A-ZĄĆĘŁŃÓŚŹŻ][\w-]*(?:\s+(?:w|dla)\s+[A-ZĄĆĘŁŃÓŚŹŻ][\w-]*|\s+[A-ZĄĆĘŁŃÓŚŹŻ][\w-]*)?)")
RE_WYDZIAL = re.compile(r"^,?\s*((?:[IVX]{1,5}\s+)?Wydział\s+[A-ZĄĆĘŁŃÓŚŹŻ][^,;()—–.]{2,60})")
RE_ADRES_SADU = re.compile(r"^(?:\s*\([^)]*\))?,?\s*((?:ul|al|pl)\.\s*[^,;()—–]{3,60},\s*\d{2}-\d{3}\s+[A-ZĄĆĘŁŃÓŚŹŻ][\w-]*)")
RE_SYGN_W_TEKSCIE = re.compile(r"\bsygn(?:atura|\.)?\s*(?:akt)?\s*:?\s*((?:[IVXLC]{1,6})\s+[A-ZĄĆĘŁŃÓŚŹŻ][A-Za-ząćęłńóśźż-]{0,6}\s+\d{1,8}/\d{2,4})")
RE_WPS_W_TEKSCIE = re.compile(r"[Ww]artość przedmiotu (?:sporu|zaskarżenia)\s*:?\s*(\d{1,3}(?:[  .]\d{3})*(?:,\d{1,2})?\s*(?:zł|PLN))")
RE_ROLA_W_TEKSCIE = re.compile(r"\b[Rr]ol[ae][^:.;\n]{0,30}:\s*([a-ząćęłńóśźż]+)")


def _pozycje(wynik, nazwa_warstwy=None, mapa=False):
    if mapa:
        sekcje = ((wynik.get("mapa_sprawy") or {}).get("sekcje") or []) if isinstance(wynik.get("mapa_sprawy"), dict) else []
        return [str(p) for s in sekcje[:1] if isinstance(s, dict) for p in s.get("pozycje") or []]
    return [str(p) for w in wynik.get("layers") or [] if isinstance(w, dict) and nazwa_warstwy in _bez_ogonkow(w.get("name"))
            for p in w.get("items") or []]


def z_tresci(wynik):
    """Nagłówek odczytany z treści wyniku zapisanego PRZED wprowadzeniem pola `sprawa` (sąd, wydział, adres sądu,
    sygnatura, wartość sporu, rola klienta). Ostrożne wzorce: tylko pełne nazwy sądów i sygnatury w ustalonym
    formacie; wynik z polem `sprawa` nie jest tu czytany."""
    h = Naglowek()
    teksty = _pozycje(wynik, "wlasciwy sad") + _pozycje(wynik, "formalnosci") + _pozycje(wynik, mapa=True)
    for t in teksty:
        m = RE_SAD.search(t)
        if not m:
            continue
        h.sad = m[1].strip()
        reszta = t[m.end():]
        w = RE_WYDZIAL.match(reszta)
        if w:
            h.wydzial = w[1].strip()
            reszta = reszta[w.end():]
        a = RE_ADRES_SADU.match(reszta)
        if a:
            h.adres_sadu = a[1].strip()
        break
    wszystko = teksty + _pozycje(wynik, "podstawa prawna")
    for t in wszystko:
        if not h.sygnatura and (m := RE_SYGN_W_TEKSCIE.search(t)):
            h.sygnatura = m[1].strip()
        if not h.wps and (m := RE_WPS_W_TEKSCIE.search(t)):
            h.wps = re.sub(r"\s+", " ", m[1]).strip()
        if not h.klient.rola and (m := RE_ROLA_W_TEKSCIE.search(t)) and rdzen_roli(m[1]):
            h.klient.rola = m[1]
    return h


# ── termin ────────────────────────────────────────────────────────────────

def _termin_z_tekstu(t):
    """Data (słownie), gdy tekst zaczyna się datą; inaczej pierwsza krótka klauzula bez treści zastępczej."""
    t = " ".join(tekst(t).split())
    if not t:
        return ""
    if RE_DATA_NA_POCZATKU.match(t):
        d = data_slownie(_data_z_polskiej(RE_DATA_NA_POCZATKU.match(t)[1]))
        if d:
            return d
    klauzula = re.split(r"\s[—–-]\s|;|\(", t)[0].strip(" ,;.")
    if not klauzula or len(klauzula) > 80 or czy_luka(klauzula) or TRESC_ZASTEPCZA.search(klauzula) \
            or not RE_OPIS_TERMINU.match(klauzula):
        return ""
    return klauzula


def _data_z_polskiej(t):
    """„19 października 2026”, „19.10.2026” albo ISO → RRRR-MM-DD (pusty napis, gdy nie da się odczytać)."""
    miesiace = ("stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września",
                "października", "listopada", "grudnia")
    m = re.match(r"^(\d{1,2})\s+([a-ząćęłńóśźż]+)\s+(\d{4})$", t, re.I)
    if m and m[2].lower() in miesiace:
        return f"{m[3]}-{miesiace.index(m[2].lower()) + 1:02d}-{int(m[1]):02d}"
    m = re.match(r"^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$", t)
    if m:
        return f"{m[3]}-{int(m[2]):02d}-{int(m[1]):02d}"
    return t


def termin(wynik, h):
    """Termin do raportu: nagłówek sprawy, potem `action.deadline`, potem pierwsza data karty kontrolnej."""
    for zrodlo in (h.termin, ((wynik or {}).get("action") or {}).get("deadline") if isinstance((wynik or {}).get("action"), dict) else None):
        t = _termin_z_tekstu(zrodlo) if isinstance(zrodlo, str) else ""
        if t:
            return t
    for pozycja in (wynik or {}).get("karta_kontrolna") or []:
        if isinstance(pozycja, dict) and isinstance(pozycja.get("termin"), str):
            d = RE_DATA_NA_POCZATKU.match(pozycja["termin"].strip())
            if d and data_slownie(_data_z_polskiej(d[1])):
                return data_slownie(_data_z_polskiej(d[1]))
    return ""


# ── komparycja pisma ──────────────────────────────────────────────────────

def _dane_klienta(kl, stare):
    pierwsza = kl.nazwa or "[imię i nazwisko]"
    adres = kl.adres or "[adres zamieszkania]"
    pesel = f"PESEL: {kl.pesel}" if kl.pesel else ("PESEL: [numer PESEL]" if re.search(r"PESEL", stare or "", re.I) else "")
    return "\n".join(x for x in (pierwsza, adres, pesel) if x)


def _dane_przeciwnej(pr, stare):
    stara = (stare or "").partition("\n")[0].strip()
    pierwsza = pr.nazwa or (stara if stara and not czy_luka(stara) else "[oznaczenie strony przeciwnej]")
    return "\n".join((pierwsza, pr.adres or "[adres strony przeciwnej]"))


def zloz_strony(wiersze, h):
    """Wiersze „rola — dane” komparycji z danymi klienta i strony przeciwnej tam, gdzie je znamy."""
    wiersze = list(wiersze)
    kl, pr = h.klient, h.przeciwna
    if not (kl.znana() or pr.znana()):
        return wiersze
    # Rola strony tylko z danych (wynik engine, dane pisma), nigdy z kolejności wierszy komparycji: przy
    # nieznanej roli klienta jego dane nadpisywały pierwszy wiersz (np. powoda, gdy klient jest pozwanym)
    # — audyt 08.10.2026, INT-07-05. Bez roli wiersze z tekstu zostają z lukami do uzupełnienia.
    rola_kl = etykieta_roli(kl.rola)
    rola_pr = etykieta_roli(pr.rola) or PRZECIWNE.get(rdzen_roli(rola_kl), "")
    wynik, uzyto_kl, uzyto_pr = [], False, False
    for rola, dane in wiersze:
        if kl.znana() and not uzyto_kl and rola_kl and rdzen_roli(rola) == rdzen_roli(rola_kl) and (rdzen_roli(rola) or rola == rola_kl):
            wynik.append((rola, _dane_klienta(kl, dane)))
            uzyto_kl = True
        elif pr.znana() and not uzyto_pr and rola_pr and rdzen_roli(rola) == rdzen_roli(rola_pr) and (rdzen_roli(rola) or rola == rola_pr):
            wynik.append((rola, _dane_przeciwnej(pr, dane)))
            uzyto_pr = True
        else:
            wynik.append((rola, dane))
    # Dopisanie wiersza strony: z rolą zawsze, bez roli tylko gdy tekst nie ma żadnych wierszy stron
    # (dodatkowa „Strona” obok powoda i pozwanego z tekstu też byłaby zgadywaniem).
    if kl.znana() and not uzyto_kl and (rola_kl or not wiersze):
        wynik.insert(0, (rola_kl or "Strona", _dane_klienta(kl, "")))
    if pr.znana() and not uzyto_pr and (rola_pr or not wiersze):
        wynik.append((rola_pr or "Strona przeciwna", _dane_przeciwnej(pr, "")))
    return wynik


def miejsce_i_data(h, dzien=None):
    """„Warszawa, dnia 7 października 2026 r.”: miejscowość z danych klienta (inaczej luka „[miejscowość]”),
    data zawsze — dzień wygenerowania dokumentu."""
    return f"{h.miejscowosc or '[miejscowość]'}, dnia {data_slownie((dzien or dzisiaj()).isoformat())}"


def adres_sadu_z_komparycji(linie, sad):
    """Adres sądu z komparycji tekstu pisma, gdy nagłówek go nie ma: linia z kodem pocztowym, której miejscowość
    zgadza się z nazwą sądu (ta sama kontrola co w engine, sprawa.py). Inaczej pusty tekst — luka zostaje."""
    for linia in linie or []:
        m = re.search(r"\b\d{2}-\d{3}\s+([^\W\d_][\w .-]*)", linia or "", re.UNICODE)
        if not m or czy_luka(linia):
            continue
        slowo = re.sub(r"[^a-z]", "", (_bez_ogonkow(m[1]).split() or [""])[0])
        # Odmiana miejscowości („Łódź” → „w Łodzi”): rdzeń bez dwóch ostatnich liter.
        rdzen = slowo[:max(3, len(slowo) - 2)]
        if rdzen and rdzen in _bez_ogonkow(sad):
            return linia.strip()
    return ""


def zastosuj_do_komparycji(k, h, dzien=None):
    """Komparycja z tekstu pisma uzupełniona danymi nagłówka; luki zostają w nawiasach kwadratowych."""
    k = dict(k)
    if h.sad:
        adres = h.adres_sadu or adres_sadu_z_komparycji(k.get("sad"), h.sad)
        k["sad"] = [h.sad] + ([h.wydzial] if h.wydzial else []) + [adres or "[adres sądu]"]
    if h.sygnatura:
        k["sygnatura"] = h.sygnatura
    elif czy_luka(k.get("sygnatura", "")):
        k["sygnatura"] = "[sygnatura akt]"
    if h.wps:
        k["wps"] = h.wps
    k["miejsce_data"] = miejsce_i_data(h, dzien)
    k["strony"] = zloz_strony(k.get("strony", []), h)
    return k


# ── luki w treści pisma ───────────────────────────────────────────────────

def _rola_w_nawiasie(rola_klienta):
    """Dopełniacze ról, które w uzupełnieniach „[imię i nazwisko pozwanego]” oznaczają klienta."""
    rdzen = rdzen_roli(rola_klienta)
    return {d for s, _, d in ROLE if s == rdzen}


def wypelnij_luki(t, h, rola_klienta=""):
    """Podstawia znane dane w uzupełnieniach w nawiasach kwadratowych w treści pisma
    („[sygnatura …]”, „[imię i nazwisko pozwanego]”, „[adres zamieszkania]”, „[numer PESEL]”, oznaczenie powoda).
    Uzupełnienia, których nie znamy (daty, miejscowość, podpis), zostają bez zmian."""
    if not t or "[" not in t:
        return t
    kl, pr = h.klient, h.przeciwna
    wlasne_role = _rola_w_nawiasie(rola_klienta or kl.rola)

    rola_pr = rdzen_roli(pr.rola) or rdzen_roli(PRZECIWNE.get(rdzen_roli(rola_klienta or kl.rola), ""))

    def podstaw(m, wartosc):
        # Uzupełnienie kończące zdanie nie dubluje kropki („… Sp. z o.o.” + „.”).
        return wartosc[:-1] if wartosc.endswith(".") and m.string[m.end():m.end() + 1] == "." else wartosc

    def zamien(m):
        w = m[0]
        wewn = _bez_ogonkow(w[1:-1])
        if h.sygnatura and re.match(r"sygn", wewn):
            return podstaw(m, h.sygnatura)
        if re.match(r"imie i nazwisko", wewn) and kl.nazwa:
            reszta = wewn[len("imie i nazwisko"):].strip()
            if not reszta or any(_bez_ogonkow(r) in reszta for r in wlasne_role):
                return podstaw(m, kl.nazwa)
        if kl.adres and re.match(r"adres zamieszkania", wewn):
            return podstaw(m, kl.adres)
        if kl.pesel and re.match(r"(numer )?pesel", wewn):
            return kl.pesel
        if pr.znana() and re.search(r"powod|wierzyciel|windykacyjn|strony przeciwnej|przeciwnik|pozwan", wewn) \
                and re.search(r"firm|nazw|oznaczen|dane|adres|siedzib", wewn) and not re.search(r"data|numer|kod", wewn):
            wymieniona = next((s for s in ("powod", "pozwan") if s in wewn), "")
            if wymieniona and wymieniona != rola_pr:
                return w
            adres_tylko = re.search(r"adres|siedzib", wewn) and not re.search(r"firm|nazw|oznaczen|imie", wewn)
            if adres_tylko:
                return podstaw(m, pr.adres) if pr.adres else w
            if pr.nazwa:
                return podstaw(m, f"{pr.nazwa}, {pr.adres}" if pr.adres and re.search(r"adres|siedzib", wewn) else pr.nazwa)
        return w

    t = RE_LUKA.sub(zamien, t)
    if kl.pesel:
        t = re.sub(r"PESEL:?\s*\[[.…_\s]*\]", f"PESEL: {kl.pesel}", t)
    return t
