#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Danaco LEX v2 — API nawigatora (LexNavigator) + LEX_TRACE
=========================================================

Jednolity, cienki interfejs nad `lex.db`, którego używa silnik i skill DanacoLex.
Spina trzy warstwy wyszukiwania i KAŻDE wywołanie loguje do LEX_TRACE — to jest
anty-halucynacyjny rdzeń pilnowany przez Audit Gate 3 (cytat prawny musi być
poprzedzony realnym wywołaniem nawigatora i rozwiązywać się do źródła z bazy).

Warstwy:
  - DOKŁADNA   — FTS5 unicode61, ranking BM25 (precyzja, frazy, lookup po kluczu)
  - MORFO      — FTS5 trigram + stemmer (recall fleksyjny: oszustwo↔oszustwa↔oszustwem)
  - POJĘCIOWA  — LSA (lex_semantyka): zbliskość sensu mimo innych słów

Metody publiczne (zgodne nazwą z dotychczasowym nawigatorem):
  pokaz_artykul · wzmocnij · pokaz_komentarz · znajdz_linie · szukaj · pakiet · master_lookup
"""
from __future__ import annotations

import contextvars
import sqlite3
import sys
import threading
import time
from contextlib import contextmanager
from dataclasses import dataclass, field, asdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import lex_semantyka as _sem               # noqa: E402
from lex_morfologia import stem_pl, _RE_TOKEN  # noqa: E402

# wagi kolumn BM25 — teza/treść waży najmocniej (sygnatura/tytuł pomocniczo)
_BM25_ORZ = "bm25(fts_orzeczenia, 1.0, 2.0, 6.0)"
_BM25_ART = "bm25(fts_artykuly, 3.0, 4.0, 2.0)"
_BM25_KOM = "bm25(fts_komentarze, 2.0, 1.0, 5.0)"


def _fraza_trigram(fraza: str) -> str:
    """Tnij słowa do rdzenia i złóż zapytanie trigramowe (AND), pomijając <3 znaki."""
    rdz = [stem_pl(t) for t in _RE_TOKEN.findall(fraza.lower())]
    termy = [f'"{r}"' for r in rdz if len(r) >= 3]
    return " AND ".join(termy)


def _bezpieczne_fts(fraza: str) -> str:
    """Normalizuje surową frazę użytkownika do bezpiecznego zapytania FTS5.

    FTS5 traktuje kropkę, ukośnik, myślnik itp. jako składnię zapytania — naturalne
    frazy prawnicze («art. 286 § 1 k.k.», «IV CSK 402/09») wywalały MATCH błędem
    `fts5: syntax error`. Tu tokenizujemy do słów/cyfr i cytujemy każdy token
    (AND), co odpowiada intencji wyszukiwania wszystkich członów frazy."""
    tokeny = _RE_TOKEN.findall(fraza.lower())
    if not tokeny:
        return '""'
    return " AND ".join(f'"{t}"' for t in tokeny)


@dataclass
class WpisTrace:
    metoda: str
    argument: str
    warstwa: str
    liczba: int
    zrodla: list = field(default_factory=list)
    ms: int = 0


class LexTrace:
    """Bufor śladu LEX JEDNEJ sprawy.

    Nawigator pozostaje współdzielony (baza read-only), ale przestaje nosić
    ślad — wpisy lądują w LexTrace podpinanym na czas wywołania
    (`LexNavigator.slad`). Serwer trzyma jeden LexTrace per katalog sprawy,
    więc ślady spraw obsługiwanych przez ten sam proces się nie mieszają.
    `zapisano_do` to pozycja ostatniej persystencji do `.danaco-index` —
    do sprawy wpinamy wyłącznie NOWE wpisy (bez duplikacji)."""

    def __init__(self, katalog_sprawy: str = ""):
        self.katalog_sprawy = katalog_sprawy
        self.wpisy: list[WpisTrace] = []
        self.zapisano_do = 0

    def dopisz(self, wpis: WpisTrace) -> None:
        self.wpisy.append(wpis)

    def raport(self) -> list[dict]:
        return [asdict(w) for w in self.wpisy]

    def nowe(self) -> list[dict]:
        """Wpisy jeszcze nie spersystowane do `.danaco-index` sprawy."""
        return [asdict(w) for w in self.wpisy[self.zapisano_do:]]

    def oznacz_zapisane(self) -> None:
        """Oznacza obecne wpisy jako spersystowane i ZWALNIA je z bufora (W6):
        pełny ślad żyje już w `.danaco-index` sprawy, więc bufor długo żyjącego
        procesu serwera nie rośnie bez końca. Wpis dopisany współbieżnie w
        trakcie zwalniania pozostaje w buforze jako nowy (`zapisano_do=0` —
        `nowe()` zwróci go przy następnej persystencji)."""
        zapisane = len(self.wpisy)
        del self.wpisy[:zapisane]
        self.zapisano_do = 0

    def __len__(self) -> int:
        return len(self.wpisy)


# Aktywny ślad LEX bieżącego kontekstu wykonania (poprawka B4): ślad jako pole
# instancji WSPÓŁDZIELONEGO nawigatora mieszał ślady spraw przy współbieżnych
# narzędziach lex_* (wątek B nadpisywał ślad podpięty przez wątek A).
# ContextVar izoluje aktywny ślad per wątek/zadanie; None = bufor domyślny.
_SLAD_AKTYWNY: "contextvars.ContextVar[LexTrace | None]" = \
    contextvars.ContextVar("danaco_lex_slad", default=None)


class LexNavigator:
    """Backend bazy Danaco LEX v2 (współdzielony; ślad w LexTrace per sprawa)."""

    def __init__(self, db_path: str | Path):
        # READ-ONLY przez URI: zwykly sqlite3.connect(sciezka) otwiera bazę RW
        # i TWORZY pusty plik, gdy bazy nie ma — dla pakietu prawnego to maskowało
        # brak bazy i otwierało drogę do przypadkowych zapisów. Brak/0 bajtów =
        # jawny błąd, nie pusta baza.
        p = Path(db_path)
        if not p.exists() or p.stat().st_size == 0:
            raise FileNotFoundError(f"baza Danaco LEX niedostępna lub pusta: {p}")
        from urllib.parse import quote
        self._db_sciezka = p
        self._db_uri = "file:" + quote(str(p.resolve()).replace("\\", "/"), safe="/:")
        # Poprawka B4 (współbieżność): jedno sqlite3.Connection współdzielone
        # przez wątki narzędzi lex_* nie jest bezpieczne wątkowo. Wybrano wariant
        # PROSTSZY: połączenie per wątek (threading.local) — baza jest read-only,
        # więc równoległych połączeń może być wiele bez konfliktu i bez locka
        # wokół każdego zapytania. Wszystkie call-site'y `self.con` bez zmian.
        self._lokalne = threading.local()
        self._polaczenia: list[sqlite3.Connection] = []
        self._polaczenia_lock = threading.Lock()
        # Ślad domyślny — wyłącznie dla bezpośredniego użycia nawigatora
        # (testy, CLI, verify_lex). W trybie serwera ślad właściwej sprawy
        # podpina `slad(...)` na czas wywołania (ContextVar — poprawka B4):
        # nawigator nie nosi śladu między sprawami ani między wątkami (§5.3).
        self._slad_domyslny: LexTrace = LexTrace()
        self._ma_semantyke = bool(self.con.execute(
            "SELECT 1 FROM sqlite_master WHERE name='semantyka_wektory'").fetchone())

    def _polacz(self) -> sqlite3.Connection:
        """Nowe połączenie read-only z bazą LEX. `check_same_thread=False`
        wyłącznie po to, by `close()` mogło domknąć połączenia wszystkich
        wątków — każde połączenie i tak wykonuje zapytania tylko w wątku,
        który je utworzył (threading.local)."""
        try:
            con = sqlite3.connect(self._db_uri + "?mode=ro", uri=True,
                                  check_same_thread=False)
        except sqlite3.OperationalError:
            # zgodność wsteczna (środowiska bez wsparcia URI) — plik już istnieje,
            # więc połączenie zwykłe niczego nie utworzy
            con = sqlite3.connect(str(self._db_sciezka), check_same_thread=False)
        con.row_factory = sqlite3.Row
        with self._polaczenia_lock:
            self._polaczenia.append(con)
        return con

    @property
    def con(self) -> sqlite3.Connection:
        """Połączenie sqlite BIEŻĄCEGO wątku (tworzone leniwie)."""
        con = getattr(self._lokalne, "con", None)
        if con is None:
            con = self._polacz()
            self._lokalne.con = con
        return con

    # ── LEX_TRACE ──
    @property
    def _slad_aktywny(self) -> LexTrace:
        """Aktywny ślad: ContextVar bieżącego kontekstu wykonania (poprawka B4)
        z fallbackiem na bufor domyślny nawigatora (bezpośrednie użycie:
        testy, CLI, verify_lex)."""
        aktywny = _SLAD_AKTYWNY.get()
        return aktywny if aktywny is not None else self._slad_domyslny

    def _trace(self, metoda, argument, warstwa, zrodla, t0):
        self._slad_aktywny.dopisz(WpisTrace(metoda, str(argument), warstwa,
                                            len(zrodla), list(zrodla)[:50],
                                            int((time.time() - t0) * 1000)))

    @property
    def lex_trace(self) -> list[WpisTrace]:
        """Wpisy AKTYWNEGO śladu (zgodność z dotychczasowym API odczytu)."""
        return self._slad_aktywny.wpisy

    def slad(self, trace: LexTrace):
        """Context manager: podpina ślad sprawy na czas wywołań nawigatora.

        Poprawka B4: ślad żyje w ContextVar (per wątek/zadanie) — współbieżne
        narzędzia lex_* dwóch spraw nie nadpisują sobie nawzajem aktywnego
        śladu na współdzielonym nawigatorze.

        Użycie (server.py):
            with nav.slad(trace_sprawy):
                pak = nav.pakiet("KK", "286")
        """
        @contextmanager
        def _ctx():
            token = _SLAD_AKTYWNY.set(trace)
            try:
                yield trace
            finally:
                _SLAD_AKTYWNY.reset(token)
        return _ctx()

    def lex_trace_raport(self) -> list[dict]:
        return self._slad_aktywny.raport()

    # ── 1. LOOKUP PO KLUCZU ──
    def pokaz_artykul(self, akt: str, numer: str) -> dict | None:
        t0 = time.time()
        r = self.con.execute(
            "SELECT oznaczenie,tytul,tekst FROM artykuly WHERE akt_skrot=? AND numer=?",
            (akt, str(numer))).fetchone()
        self._trace("pokaz_artykul", f"{akt}:{numer}", "dokladna",
                    [r["oznaczenie"]] if r else [], t0)
        return dict(r) if r else None

    def pokaz_komentarz(self, akt: str, numer: str) -> list[dict]:
        t0 = time.time()
        rows = self.con.execute(
            "SELECT autor,tytul_artykulu,publikacja,tresc,sciezka FROM komentarze "
            "WHERE kodeks=? AND numer_artykulu=?", (akt, str(numer))).fetchall()
        out = [dict(r) for r in rows]
        self._trace("pokaz_komentarz", f"{akt}:{numer}", "dokladna",
                    [r["autor"] for r in rows], t0)
        return out

    # ── 2. CROSS-REFERENCE (wzmocnienie) ──
    def wzmocnij(self, akt: str, numer: str, limit: int = 50,
                 paragraf: str | None = None) -> list[dict]:
        """Orzeczenia powołujące dany przepis (z opcjonalnym filtrem po §).

        audyt v2 #50: docstring obiecywał filtr po §, ale implementacja go nie
        miała (kolumna op.paragraf była tylko w SELECT). Param `paragraf`
        zawęża wynik do orzeczeń powołujących konkretny § przepisu."""
        t0 = time.time()
        sql = ("SELECT o.sygnatura,o.sad_typ,o.data_wyroku,op.paragraf,o.lex_nr "
               "FROM orzeczenie_przepisy op JOIN orzeczenia o ON o.id=op.orzeczenie_id "
               "WHERE op.akt_skrot=? AND op.numer=?")
        params: list = [akt, str(numer)]
        if paragraf:
            sql += " AND op.paragraf=?"
            params.append(str(paragraf))
        sql += " ORDER BY o.data_wyroku DESC LIMIT ?"
        params.append(limit)
        rows = self.con.execute(sql, tuple(params)).fetchall()
        out = [dict(r) for r in rows]
        self._trace("wzmocnij", f"{akt}:{numer}", "cross-ref",
                    [r["sygnatura"] for r in rows], t0)
        return out

    def znajdz_linie(self, fraza: str, limit: int = 10) -> list[dict]:
        t0 = time.time()
        sql = ("SELECT l.tytul,l.autor,l.zagadnienie,l.liczba_cytowanych "
               "FROM fts_linie f JOIN linie l ON l.id=f.rowid "
               "WHERE fts_linie MATCH ? ORDER BY bm25(fts_linie) LIMIT ?")
        try:
            rows = self.con.execute(sql, (fraza, limit)).fetchall()
        except sqlite3.OperationalError:
            # fraza z kropką/ukośnikiem itp. = błąd składni FTS5 — powtórz bezpiecznie
            rows = self.con.execute(sql, (_bezpieczne_fts(fraza), limit)).fetchall()
        out = [dict(r) for r in rows]
        self._trace("znajdz_linie", fraza, "dokladna", [r["tytul"] for r in rows], t0)
        return out

    # ── 3. WYSZUKIWANIE TEKSTOWE (dokładne + morfologiczne) ──
    def szukaj_tekst(self, fraza: str, typ: str = "orzeczenie", limit: int = 10) -> list[dict]:
        t0 = time.time()
        tab = {"orzeczenie": ("fts_orzeczenia", "orzeczenia", _BM25_ORZ, "sygnatura"),
               "artykul": ("fts_artykuly", "artykuly", _BM25_ART, "oznaczenie"),
               "komentarz": ("fts_komentarze", "komentarze", _BM25_KOM, "id")}.get(typ)
        if tab is None:
            raise ValueError(
                f"nieznany typ wyszukiwania: {typ!r}; dozwolone: orzeczenie/artykul/komentarz")
        fts, baza, bm25, etyk = tab
        # warstwa dokładna (fraza z interpunkcją → bezpieczna wersja tokenizowana;
        # frazy typu «art. 286 § 1 k.k.» / «IV CSK 402/09» to błąd składni FTS5)
        sql = (f"SELECT b.* FROM {fts} f JOIN {baza} b ON b.id=f.rowid "
               f"WHERE {fts} MATCH ? ORDER BY {bm25} LIMIT ?")
        try:
            rows = self.con.execute(sql, (fraza, limit)).fetchall()
        except sqlite3.OperationalError:
            rows = self.con.execute(sql, (_bezpieczne_fts(fraza), limit)).fetchall()
        warstwa = "dokladna"
        # gdy mało trafień — dołóż morfologiczny (trigram na rdzeniach)
        if len(rows) < limit:
            tq = _fraza_trigram(fraza)
            if tq:
                widziane = {r["id"] for r in rows}
                extra = self.con.execute(
                    f"SELECT b.* FROM {fts}_tri f JOIN {baza} b ON b.id=f.rowid "
                    f"WHERE {fts}_tri MATCH ? LIMIT ?", (tq, limit * 3)).fetchall()
                for r in extra:
                    if r["id"] not in widziane:
                        rows.append(r); widziane.add(r["id"])
                        if len(rows) >= limit:
                            break
                if extra:
                    warstwa = "dokladna+morfo"
        out = [dict(r) for r in rows[:limit]]
        self._trace("szukaj_tekst", fraza, warstwa,
                    [r.get(etyk, r.get("id")) for r in out], t0)
        return out

    # ── 4. WYSZUKIWANIE POJĘCIOWE (LSA) ──
    def szukaj_pojeciowo(self, fraza: str, typ: str | None = "orzeczenie",
                         limit: int = 10) -> list[dict]:
        t0 = time.time()
        if not self._ma_semantyke:
            return []
        traf = _sem.szukaj(self.con, fraza, limit, typ)
        out = []
        for tp, rid, sim in traf:
            # H3: każde trafienie semantyczne niesie kotwicę prowenancji
            # (sygnatura/lex_nr/sciezka) — wynik zawsze rozwiązuje się do źródła,
            # zgodnie z antyhalucynacyjnym rdzeniem LEX.
            tab = {"orzeczenie": ("orzeczenia", "sygnatura,sad_typ,data_wyroku,lex_nr,sciezka,substr(teza,1,200) teza"),
                   "komentarz": ("komentarze", "kodeks,numer_artykulu,autor,sciezka"),
                   "linia": ("linie", "tytul,autor,sciezka"),
                   "artykul": ("artykuly", "oznaczenie,tytul")}[tp]
            r = self.con.execute(f"SELECT {tab[1]} FROM {tab[0]} WHERE id=?", (rid,)).fetchone()
            d = dict(r) if r else {}
            d["_typ"] = tp; d["_id"] = rid; d["_podobienstwo"] = round(sim, 3)
            out.append(d)
        self._trace("szukaj_pojeciowo", fraza, "semantyczna",
                    [d.get("sygnatura") or d.get("oznaczenie") or d.get("tytul") for d in out], t0)
        return out

    # ── 5. SZUKAJ HYBRYDOWY (jedno wejście) ──
    def szukaj(self, fraza: str, typ: str = "orzeczenie", limit: int = 10) -> dict:
        """Łączy warstwę tekstową i pojęciową; zwraca obie listy + scalone top.
        Nieznany `typ` → strukturalny błąd (nie goły wyjątek wychodzący z narzędzia MCP)."""
        if typ not in ("orzeczenie", "artykul", "komentarz"):
            return {"fraza": fraza, "typ": typ, "tekstowo": [], "pojeciowo": [],
                    "_blad": f"nieznany typ: {typ}",
                    "dozwolone": ["orzeczenie", "artykul", "komentarz"]}
        tekst = self.szukaj_tekst(fraza, typ, limit)
        poj = self.szukaj_pojeciowo(fraza, typ, limit) if self._ma_semantyke else []
        return {"fraza": fraza, "typ": typ, "tekstowo": tekst, "pojeciowo": poj}

    # ── 6. PAKIET — komplet wiedzy o przepisie (forcing mechanism) ──
    def pakiet(self, akt: str, numer: str) -> dict:
        """Przepis + orzecznictwo (cross-ref) + komentarze + linie — jedno wywołanie."""
        t0 = time.time()
        przepis = self.pokaz_artykul(akt, numer)
        orzecznictwo = self.wzmocnij(akt, numer)
        komentarze = self.pokaz_komentarz(akt, numer)
        try:                                  # MATCH z surowym akt/numer — cudzysłów
            linie = self.znajdz_linie(f'"{akt}" "{numer}"', 5)  # rozbiłby składnię FTS5
        except sqlite3.OperationalError:
            linie = []
        pak = {"przepis": przepis, "orzecznictwo": orzecznictwo,
               "komentarze": komentarze, "linie": linie}
        # Nieistniejacy przepis: jawny marker braku (spojnie z pokaz_artykul/_brak),
        # by konsument nie traktowal pustego pakietu jak potwierdzonego braku regulacji.
        if przepis is None:
            pak["_brak_przepisu"] = True
        self._trace("pakiet", f"{akt}:{numer}", "agregat",
                    [f"{akt} {numer}"], t0)
        return pak

    def master_lookup(self, akt: str, numer: str) -> dict:
        return self.pakiet(akt, numer)

    # -- 7. WIERNOSC CYTATU (Gate 8) --
    def wiernosc_cytatu(self, teza_pisma: str, sygnatura: str) -> dict:
        """Wiernosc cytatu: cosine(teza_pisma, teza_orzeczenia) w przestrzeni LSA.
        Wejscie dla Audit Gate 8 - wykrywa 'cytat naciagany' (sygnatura istnieje,
        ale teza pisma nie wynika z tezy orzeczenia). Nie zastepuje oceny
        merytorycznej operatora. Zwraca: {sygnatura, podobienstwo, status}.
        status: WIERNY (>=0.5) / SLABY (0.3-0.5) / NACIAGANY (<0.3) /
        BRAK_SEMANTYKI / NIE_ZNALEZIONO / BRAK_WEKTORA.

        audyt v2 #9: liczy MAX cosinus po WSZYSTKICH orzeczeniach tej sygnatury
        (124 grupy duplikatów sygnatur, 105 z różnymi tezami) — wcześniej
        fetchone() brało pierwszy wiersz, co dawało fałszywy NACIAGANY wobec
        innego orzeczenia I przepuszczało naciągany cytat trafiający w inną tezę.
        Gdy sygnatura niejednoznaczna, wynik niesie `niejednoznacznosc=True`.
        audyt v2 #26: istnienie sygnatury sprawdzane PRZED warstwą semantyczną —
        brak sygnatury = NIE_ZNALEZIONO niezależnie od LSA (Gate 8 nie przepuszcza
        na zdegradowanej bazie bez wektorów)."""
        t0 = time.time()
        rows = self.con.execute(
            "SELECT id, data_wyroku, lex_nr FROM orzeczenia WHERE sygnatura=?",
            (sygnatura,)).fetchall()
        if not rows:
            self._trace("wiernosc_cytatu", sygnatura, "semantyczna", [], t0)
            return {"sygnatura": sygnatura, "podobienstwo": None, "status": "NIE_ZNALEZIONO"}
        if not self._ma_semantyke:
            self._trace("wiernosc_cytatu", sygnatura, "semantyczna", [sygnatura], t0)
            return {"sygnatura": sygnatura, "podobienstwo": None, "status": "BRAK_SEMANTYKI",
                    "orzeczen_dopasowanych": len(rows)}
        qv = _sem.wektor_zapytania(self.con, teza_pisma)
        if qv is None:
            self._trace("wiernosc_cytatu", sygnatura, "semantyczna", [sygnatura], t0)
            return {"sygnatura": sygnatura, "podobienstwo": None, "status": "BRAK_WEKTORA",
                    "orzeczen_dopasowanych": len(rows)}
        import numpy as _np
        najlepszy = None   # (sim, row)
        ocenionych = 0
        for r in rows:
            vrow = self.con.execute(
                "SELECT vec FROM semantyka_wektory WHERE typ='orzeczenie' AND ref_id=?",
                (r["id"],)).fetchone()
            if vrow is None:
                continue
            dv = _np.frombuffer(vrow["vec"], dtype=_np.float32)
            nrm = float(_np.linalg.norm(dv))
            sim = (float(dv @ qv) / nrm) if nrm > 0 else 0.0
            ocenionych += 1
            if najlepszy is None or sim > najlepszy[0]:
                najlepszy = (sim, r)
        if najlepszy is None:
            self._trace("wiernosc_cytatu", sygnatura, "semantyczna", [sygnatura], t0)
            return {"sygnatura": sygnatura, "podobienstwo": None, "status": "BRAK_WEKTORA",
                    "orzeczen_dopasowanych": len(rows)}
        sim, r = najlepszy
        status = "WIERNY" if sim >= 0.5 else ("SLABY" if sim >= 0.3 else "NACIAGANY")
        wynik = {"sygnatura": sygnatura, "podobienstwo": round(sim, 3), "status": status,
                 "data_wyroku": r["data_wyroku"], "lex_nr": r["lex_nr"],
                 "orzeczen_dopasowanych": len(rows), "orzeczen_ocenionych": ocenionych}
        if len(rows) > 1:
            # ostrzeżenie: sygnatura niejednoznaczna — wynik to MAX po wszystkich tezach
            wynik["niejednoznacznosc"] = True
        self._trace("wiernosc_cytatu", sygnatura, "semantyczna", [sygnatura], t0)
        return wynik

    def stan_bazy(self) -> dict:
        """Liczy na zywo zawartosc bazy (jedno zrodlo prawdy dla statystyk)."""
        def _n(tab):
            try:
                return self.con.execute(f"SELECT COUNT(*) FROM {tab}").fetchone()[0]
            except sqlite3.Error:           # brak tabeli/uszkodzona baza — None, nie maskuj innych błędów
                return None
        return {
            "akty": _n("akty"), "artykuly": _n("artykuly"),
            "orzeczenia": _n("orzeczenia"), "orzeczenie_przepisy": _n("orzeczenie_przepisy"),
            "komentarze": _n("komentarze"), "linie": _n("linie"),
            "wektory_semantyczne": _n("semantyka_wektory"),
            "ma_semantyke": self._ma_semantyke,
        }

    def close(self):
        """Zamyka połączenia WSZYSTKICH wątków (możliwe dzięki
        check_same_thread=False — zob. _polacz)."""
        with self._polaczenia_lock:
            polaczenia, self._polaczenia = self._polaczenia, []
        for con in polaczenia:
            try:
                con.close()
            except sqlite3.Error:
                pass
        self._lokalne = threading.local()


# ── szybki self-test / demo ──
if __name__ == "__main__":
    import argparse, json
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", required=True)
    ap.add_argument("--demo", action="store_true")
    a = ap.parse_args()
    nav = LexNavigator(a.db)
    if a.demo:
        print("# pokaz_artykul KK 286")
        art = nav.pokaz_artykul("KK", "286")
        print("  ", art["oznaczenie"], "—", art["tytul"])
        print("# wzmocnij KK 286 (cross-ref, top3)")
        for r in nav.wzmocnij("KK", "286", 3):
            print("  ", r["sygnatura"], r["sad_typ"], "§", r["paragraf"])
        print("# szukaj_tekst 'oszustwo' (dokładna+morfo)")
        for r in nav.szukaj_tekst("oszustwo", "orzeczenie", 3):
            print("  ", r["sygnatura"])
        print("# szukaj_pojeciowo 'okłamanie dla zysku' (LSA)")
        for r in nav.szukaj_pojeciowo("okłamanie dla zysku majątkowego", "orzeczenie", 3):
            print("  ", r.get("sygnatura"), r.get("_podobienstwo"))
        print("# pakiet KK 286 — liczby")
        p = nav.pakiet("KK", "286")
        print("   przepis:", bool(p["przepis"]), "| orzeczeń:", len(p["orzecznictwo"]),
              "| komentarzy:", len(p["komentarze"]), "| linii:", len(p["linie"]))
        print("\n# LEX_TRACE:")
        print(json.dumps(nav.lex_trace_raport(), ensure_ascii=False, indent=1)[:900])
    nav.close()
