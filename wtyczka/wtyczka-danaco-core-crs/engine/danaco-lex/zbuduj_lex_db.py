#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Danaco LEX v2 — builder bazy SQLite + FTS5
==========================================

Buduje jednolitą, indeksowaną bazę `lex.db` z korpusu Danaco LEX (pliki .md z
front-matterem YAML). Zastępuje lookup po słownikach JSON realną wyszukiwarką:
pełnotekstową (FTS5, ranking BM25), z filtrami i relacyjnym cross-reference.

Warstwy:
  - tabele relacyjne: akty, artykuly, orzeczenia, komentarze, linie + cross-ref
  - wirtualne tabele FTS5 (unicode61 + remove_diacritics) dla treści przeszukiwalnej

Determinizm: baza budowana RAZ z korpusu; każdy rekord ma ścieżkę źródłową i hash
(gdy dostępny), więc cytat z LEX_TRACE zawsze rozwiązuje się do realnego pliku.

Użycie:
  python3 zbuduj_lex_db.py --zrodlo <katalog bazy/> --wyjscie lex.db
"""
from __future__ import annotations

import argparse
import re
import sqlite3
import sys
from pathlib import Path

try:
    import yaml
except ImportError:
    sys.exit("BLAD: wymagany PyYAML (pip install pyyaml --break-system-packages)")

# ── tokenizer FTS5 wspolny dla wszystkich tabel (dobry dla polszczyzny) ──
FTS_TOKENIZE = '"unicode61 remove_diacritics 2"'

# ── normalizacja odwolan do przepisow (k.k. -> KK) dla cross-reference ──
ALIASY_AKTOW = {
    "k.c.": "KC", "kc": "KC",
    "k.k.": "KK", "kk": "KK",
    "k.p.c.": "KPC", "kpc": "KPC",
    "k.p.k.": "KPK", "kpk": "KPK",
    "k.p.a.": "KPA", "kpa": "KPA",
    "k.k.s.": "KKS", "kks": "KKS",
    "k.k.w.": "KKW", "kkw": "KKW",
    "k.w.": "KW", "kw": "KW",
    "k.p.": "KP", "kp": "KP",
    "k.s.h.": "KSH", "ksh": "KSH",
    "k.r.o.": "KRO", "kro": "KRO",
    "p.p.s.a.": "PPSA", "ppsa": "PPSA",
    "o.p.": "OP", "op": "OP",
    "u.k.s.c.": "UKSC", "uksc": "UKSC",
    "k.p.s.w.": "KPSW", "k.p.w.": "KPSW",
    "u.k.w.h.": "UKWH", "u.s.p.": "USP", "p.u.s.p.": "USP",
    "k.r.": "KRO",
    # akty obecne w bazie pod innym skrotem (domkniecie cross-ref)
    "u.s.u.s.": "UoSUS", "u.e.r.f.u.s.": "UoEmRent", "u.p.s.": "UPS",
    "u.s.d.g.": "PrPrzed",
    # nowe akty (energetyka)
    "pr.en.": "PrEn", "pr. en.": "PrEn",
}
# regex wszystkich aliasow (najdluzsze najpierw) — wykrywa akt GDZIEKOLWIEK w odwolaniu
_RE_AKT = re.compile("|".join(re.escape(a) for a in sorted(ALIASY_AKTOW, key=len, reverse=True)), re.IGNORECASE)

_RE_ART = re.compile(r"^Art\.\s+(\d+[a-z]?)\.?\s*(\[[^\]]*\])?", re.M)
_RE_PAR = re.compile(r"^§\s+(\d+[a-z]?)\.\s*(\[[^\]]*\])?", re.M)  # rozporzadzenia/regulaminy (struktura §)

SADY_Z_SCIEZKI = {"SN", "SA", "SO", "SOKiK", "NSA", "WSA", "TK"}
DZIEDZINY_Z_SCIEZKI = {"karne", "cywilne", "uchwaly", "ubezpieczen",
                       "pracy", "zagadnienia-prawne", "gospodarcze"}

# ── dziedzina z KODU SYGNATURY (symbol repertorium = izba/wydzial) ──
# Autorytatywniejsze niz etykieta korpusu (sciezka/YAML bywaja bledne:
# AKa=apel. karna trafiala do 'cywilne', CSKP=kasacja cywilna do 'karne').
KODY_DZIEDZINA = {
    # apelacja — druga litera rozroznia izbe
    "ACa": "cywilne", "ACz": "cywilne",
    "AKa": "karne", "AKz": "karne", "AKo": "karne",
    "AUa": "ubezpieczen", "APa": "pracy",
    "AGa": "gospodarcze", "Amz": "gospodarcze",
}


def dziedzina_z_sygnatury(syg: str | None) -> str | None:
    """II USKP 107/24 -> 'ubezpieczen'; zwraca None gdy kod nieznany."""
    if not syg:
        return None
    czesci = syg.split()
    if len(czesci) < 2:
        return None
    kod = czesci[1]
    if kod in KODY_DZIEDZINA:
        return KODY_DZIEDZINA[kod]
    if kod.startswith("NSN"):
        if kod.endswith("c"):
            return "cywilne"
        if kod.endswith("k"):
            return "karne"
        return "kontrola-nadzwyczajna"
    p = kod[0]
    return {"C": "cywilne", "K": "karne", "P": "pracy", "U": "ubezpieczen",
            "G": "gospodarcze", "F": "administracyjne", "D": "dyscyplinarne",
            "N": "kontrola-nadzwyczajna"}.get(p)


def czytaj_frontmatter(plik: Path) -> tuple[dict, str]:
    """Zwraca (metadane_yaml, tresc_body) dla pliku .md z front-matterem."""
    txt = plik.read_text(encoding="utf-8")
    if txt.startswith("---"):
        czesci = txt.split("---", 2)
        if len(czesci) >= 3:
            try:
                meta = yaml.safe_load(czesci[1]) or {}
            except yaml.YAMLError:
                meta = {}
            return (meta if isinstance(meta, dict) else {}), czesci[2].strip()
    return {}, txt.strip()


def normalizuj_skrot(surowy: str) -> str | None:
    """k.p.k. -> KPK; zwraca None gdy nieznany."""
    klucz = surowy.strip().lower().rstrip(".").replace(" ", "")
    klucz_z_kropkami = surowy.strip().lower()
    return ALIASY_AKTOW.get(klucz_z_kropkami) or ALIASY_AKTOW.get(klucz)


def parsuj_odwolanie(surowy: str) -> tuple[str | None, str | None, str | None]:
    """'art. 100 § 2 pkt 4 k.p.' -> ('KP', '100', '2'). Akt wykrywany GDZIEKOLWIEK,
    odpornie na wtracenia (pkt/ust/lit/zd)."""
    mnum = re.search(r"art\.?\s*(\d+[a-z]?)", surowy, re.IGNORECASE)
    numer = mnum.group(1) if mnum else None
    mpar = re.search(r"§\s*(\d+[a-z]?)", surowy)
    paragraf = mpar.group(1) if mpar else None
    trafienia = list(_RE_AKT.finditer(surowy))
    skrot = None
    if trafienia:  # akt to zwykle ostatni token odwolania
        skrot = normalizuj_skrot(trafienia[-1].group(0))
    return skrot, numer, paragraf


def wytnij_teze(body: str) -> str:
    """Z ciala orzeczenia wytnij sama teze (po '## Teza'/'## Tezy'),
    pomijajac naglowek (# sygn., **LEX nr**, **Data** itd.). Gdy brak sekcji
    — zwroc cale cialo bez linii naglowkowych."""
    m = re.search(r"^##\s+Tezy?\s*$", body, re.M)
    if m:
        return body[m.end():].strip()
    # fallback: usun linie zaczynajace sie od # albo ** (naglowek)
    linie = [l for l in body.splitlines() if not l.lstrip().startswith(("#", "**"))]
    return "\n".join(linie).strip()


def s(v) -> str | None:
    """YAML-owe None/listy -> string lub None."""
    if v is None:
        return None
    if isinstance(v, (list, dict)):
        return str(v)
    return str(v)


# ──────────────────────────────────────────────────────────────────────────
#  SCHEMAT
# ──────────────────────────────────────────────────────────────────────────
SCHEMAT = f"""
PRAGMA foreign_keys = ON;

CREATE TABLE akty (
    id INTEGER PRIMARY KEY,
    skrot TEXT UNIQUE, nazwa TEXT, dziedzina TEXT, publikator TEXT,
    data_aktu TEXT, wejscie_w_zycie TEXT, wersja_od TEXT, status TEXT,
    data_konwersji TEXT, plik TEXT
);

CREATE TABLE artykuly (
    id INTEGER PRIMARY KEY,
    akt_skrot TEXT, numer TEXT, oznaczenie TEXT, tytul TEXT, tekst TEXT, pozycja INTEGER
);
CREATE INDEX idx_art_akt_numer ON artykuly(akt_skrot, numer);

CREATE TABLE orzeczenia (
    id INTEGER PRIMARY KEY,
    sygnatura TEXT, sad TEXT, sad_typ TEXT, dziedzina TEXT, dziedzina_zrodlowa TEXT,
    rodzaj TEXT, data_wyroku TEXT, lex_nr TEXT, status TEXT, tytul TEXT, teza TEXT,
    sciezka TEXT, hash TEXT
);
CREATE INDEX idx_orz_sygn ON orzeczenia(sygnatura);
CREATE INDEX idx_orz_lex ON orzeczenia(lex_nr);
CREATE INDEX idx_orz_filtr ON orzeczenia(sad_typ, dziedzina, data_wyroku);

CREATE TABLE orzeczenie_przepisy (
    orzeczenie_id INTEGER, surowy TEXT, akt_skrot TEXT, numer TEXT, paragraf TEXT
);
CREATE INDEX idx_op_orz ON orzeczenie_przepisy(orzeczenie_id);
CREATE INDEX idx_op_przepis ON orzeczenie_przepisy(akt_skrot, numer);

CREATE TABLE komentarze (
    id INTEGER PRIMARY KEY,
    kodeks TEXT, numer_artykulu TEXT, tytul_artykulu TEXT, autor TEXT,
    publikacja TEXT, rok_wydania TEXT, wydawnictwo TEXT, stan_prawny TEXT,
    kompletnosc TEXT, liczba_znakow INTEGER, tresc TEXT, sciezka TEXT, hash TEXT
);
CREATE INDEX idx_kom_przepis ON komentarze(kodeks, numer_artykulu);
CREATE INDEX idx_kom_autor ON komentarze(autor);

CREATE TABLE linie (
    id INTEGER PRIMARY KEY,
    tytul TEXT, autor TEXT, publikator TEXT, rok TEXT, status TEXT,
    dziedzina TEXT, zagadnienie TEXT, liczba_pogladow INTEGER,
    liczba_cytowanych INTEGER, tresc TEXT, sciezka TEXT
);

CREATE TABLE linia_orzeczenia (
    linia_id INTEGER, sygnatura TEXT, lex_nr TEXT
);
CREATE INDEX idx_lo_linia ON linia_orzeczenia(linia_id);
CREATE INDEX idx_lo_sygn ON linia_orzeczenia(sygnatura);

-- ── FTS5 (external content, ranking BM25) ──
CREATE VIRTUAL TABLE fts_artykuly USING fts5(
    oznaczenie, tytul, tekst,
    content='artykuly', content_rowid='id', tokenize={FTS_TOKENIZE});
CREATE VIRTUAL TABLE fts_orzeczenia USING fts5(
    sygnatura, tytul, teza,
    content='orzeczenia', content_rowid='id', tokenize={FTS_TOKENIZE});
CREATE VIRTUAL TABLE fts_komentarze USING fts5(
    tytul_artykulu, autor, tresc,
    content='komentarze', content_rowid='id', tokenize={FTS_TOKENIZE});
CREATE VIRTUAL TABLE fts_linie USING fts5(
    tytul, zagadnienie, tresc,
    content='linie', content_rowid='id', tokenize={FTS_TOKENIZE});

-- ── FTS5 trigram (recall morfologiczny: 'sad'/'sadzie'/'sadow' wspolny podciag) ──
CREATE VIRTUAL TABLE fts_artykuly_tri USING fts5(
    tekst, content='artykuly', content_rowid='id', tokenize='trigram');
CREATE VIRTUAL TABLE fts_orzeczenia_tri USING fts5(
    teza, content='orzeczenia', content_rowid='id', tokenize='trigram');
CREATE VIRTUAL TABLE fts_komentarze_tri USING fts5(
    tresc, content='komentarze', content_rowid='id', tokenize='trigram');
CREATE VIRTUAL TABLE fts_linie_tri USING fts5(
    tresc, content='linie', content_rowid='id', tokenize='trigram');
"""


def buduj(zrodlo: Path, wyjscie: Path) -> dict:
    import os
    # Buduj do pliku TYMCZASOWEGO; podmień atomowo na `wyjscie` dopiero po sukcesie
    # i PRAGMA quick_check (footer) — przerwany build nie zostawi częściowej bazy
    # w miejscu działającego korpusu (guard rozmiar>0 nie wykryłby obcięcia).
    tmp = wyjscie.parent / f".{wyjscie.name}.budowa.tmp"
    if tmp.exists():
        tmp.unlink()
    con = sqlite3.connect(tmp)
    con.executescript(SCHEMAT)
    cur = con.cursor()
    licz = {"akty": 0, "artykuly": 0, "orzeczenia": 0, "orz_przepisy": 0,
            "komentarze": 0, "linie": 0, "linia_orz": 0,
            "akty_bez_artykulow": 0, "orz_przepisy_bez_aktu": 0}

    # ── 1. PRZEPISY -> akty + artykuly ──
    for plik in sorted((zrodlo / "przepisy").glob("*.md")):
        meta, body = czytaj_frontmatter(plik)
        skrot = s(meta.get("skrot")) or plik.stem.split("_")[0]
        cur.execute(
            "INSERT INTO akty(skrot,nazwa,dziedzina,publikator,data_aktu,"
            "wejscie_w_zycie,wersja_od,status,data_konwersji,plik) "
            "VALUES(?,?,?,?,?,?,?,?,?,?)",
            (skrot, s(meta.get("nazwa")), s(meta.get("dziedzina")),
             s(meta.get("publikator")), s(meta.get("data_aktu")),
             s(meta.get("wejscie_w_zycie")), s(meta.get("wersja_od")),
             s(meta.get("status")), s(meta.get("data_konwersji")), plik.name))
        licz["akty"] += 1
        traf = list(_RE_ART.finditer(body))
        prefiks = "art."
        if not traf:                      # akt o strukturze § (rozporzadzenie/regulamin)
            traf = list(_RE_PAR.finditer(body))
            prefiks = "§"
        for i, m in enumerate(traf):
            numer = m.group(1)
            tytul = (m.group(2) or "").strip("[]") or None
            start = m.start()
            koniec = traf[i + 1].start() if i + 1 < len(traf) else len(body)
            tekst = body[start:koniec].strip()
            cur.execute(
                "INSERT INTO artykuly(akt_skrot,numer,oznaczenie,tytul,tekst,pozycja) "
                "VALUES(?,?,?,?,?,?)",
                (skrot, numer, f"{prefiks} {numer} {skrot}", tytul, tekst, i))
            licz["artykuly"] += 1
        if not traf:                        # akt bez rozpoznanej jednostki redakcyjnej
            licz["akty_bez_artykulow"] += 1  # (parser nie wykrył art./§ — widoczne w podsumowaniu)

    # ── 2. ORZECZNICTWO -> orzeczenia + cross-ref ──
    for plik in (zrodlo / "orzecznictwo").rglob("*.md"):
        meta, body = czytaj_frontmatter(plik)
        if meta.get("typ") != "orzeczenie" and "sygnatura" not in meta:
            continue
        # uzupelnij sad_typ / dziedzina ze sciezki, gdy brak w YAML
        czesci = plik.relative_to(zrodlo / "orzecznictwo").parts
        sad_typ = s(meta.get("sad_typ"))
        dziedzina_zrodlowa = s(meta.get("dziedzina"))
        for cz in czesci:
            if sad_typ is None and cz in SADY_Z_SCIEZKI:
                sad_typ = cz
            if dziedzina_zrodlowa is None and cz in DZIEDZINY_Z_SCIEZKI:
                dziedzina_zrodlowa = cz
        # dziedzina KANONICZNA z kodu sygnatury; fallback do etykiety zrodlowej
        dziedzina = dziedzina_z_sygnatury(s(meta.get("sygnatura"))) or dziedzina_zrodlowa
        cur.execute(
            "INSERT INTO orzeczenia(sygnatura,sad,sad_typ,dziedzina,dziedzina_zrodlowa,"
            "rodzaj,data_wyroku,lex_nr,status,tytul,teza,sciezka,hash) "
            "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (s(meta.get("sygnatura")), s(meta.get("sad")), sad_typ,
             dziedzina, dziedzina_zrodlowa, s(meta.get("rodzaj")), s(meta.get("data_wyroku")),
             s(meta.get("lex_nr")), s(meta.get("status")), s(meta.get("tytul")),
             wytnij_teze(body), str(plik.relative_to(zrodlo)), s(meta.get("hash_sha256"))))
        oid = cur.lastrowid
        licz["orzeczenia"] += 1
        for ref in (meta.get("powolane_przepisy") or []):
            skrot, numer, paragraf = parsuj_odwolanie(str(ref))
            if skrot is None:               # odwołanie z nierozpoznanym aktem —
                licz["orz_przepisy_bez_aktu"] += 1  # cross-ref nieosiągalny przez wzmocnij()
            cur.execute(
                "INSERT INTO orzeczenie_przepisy(orzeczenie_id,surowy,akt_skrot,numer,paragraf) "
                "VALUES(?,?,?,?,?)", (oid, str(ref), skrot, numer, paragraf))
            licz["orz_przepisy"] += 1

    # ── 3. KOMENTARZE ──
    for plik in (zrodlo / "komentarze").rglob("*.md"):
        meta, body = czytaj_frontmatter(plik)
        if "numer_artykulu" not in meta and "kodeks" not in meta:
            continue
        cur.execute(
            "INSERT INTO komentarze(kodeks,numer_artykulu,tytul_artykulu,autor,"
            "publikacja,rok_wydania,wydawnictwo,stan_prawny,kompletnosc,"
            "liczba_znakow,tresc,sciezka,hash) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (s(meta.get("kodeks")), s(meta.get("numer_artykulu")),
             s(meta.get("tytul_artykulu")), s(meta.get("autor")),
             s(meta.get("publikacja")), s(meta.get("rok_wydania")),
             s(meta.get("wydawnictwo")), s(meta.get("stan_prawny")),
             s(meta.get("kompletnosc")),
             meta.get("liczba_znakow") if isinstance(meta.get("liczba_znakow"), int) else None,
             body, str(plik.relative_to(zrodlo)), s(meta.get("hash_sha256"))))
        licz["komentarze"] += 1

    # ── 4. LINIE ORZECZNICZE -> linie + cross-ref ──
    for plik in (zrodlo / "linie_orzecznicze").rglob("*.md"):
        meta, body = czytaj_frontmatter(plik)
        if meta.get("typ") != "linia_orzecznicza" and "zagadnienie" not in meta:
            continue
        cur.execute(
            "INSERT INTO linie(tytul,autor,publikator,rok,status,dziedzina,"
            "zagadnienie,liczba_pogladow,liczba_cytowanych,tresc,sciezka) "
            "VALUES(?,?,?,?,?,?,?,?,?,?,?)",
            (s(meta.get("tytul")), s(meta.get("autor")), s(meta.get("publikator")),
             s(meta.get("rok")), s(meta.get("status")), s(meta.get("dziedzina")),
             s(meta.get("zagadnienie")),
             meta.get("liczba_pogladow") if isinstance(meta.get("liczba_pogladow"), int) else None,
             meta.get("liczba_cytowanych_orzeczen") if isinstance(meta.get("liczba_cytowanych_orzeczen"), int) else None,
             body, str(plik.relative_to(zrodlo))))
        lid = cur.lastrowid
        licz["linie"] += 1
        for cyt in (meta.get("cytowane_orzeczenia") or []):
            syg = cyt.get("sygnatura") if isinstance(cyt, dict) else str(cyt)
            lex_nr = None
            if syg:
                ml = re.search(r"LEX nr (\d+)", syg)
                lex_nr = ml.group(1) if ml else None
                syg = re.sub(r"\s*\(LEX nr \d+\)", "", syg).strip()
            cur.execute(
                "INSERT INTO linia_orzeczenia(linia_id,sygnatura,lex_nr) VALUES(?,?,?)",
                (lid, syg, lex_nr))
            licz["linia_orz"] += 1

    # ── 5. Populacja FTS5 z tabel bazowych ──
    cur.executescript("""
        INSERT INTO fts_artykuly(rowid,oznaczenie,tytul,tekst)
            SELECT id,oznaczenie,tytul,tekst FROM artykuly;
        INSERT INTO fts_orzeczenia(rowid,sygnatura,tytul,teza)
            SELECT id,sygnatura,tytul,teza FROM orzeczenia;
        INSERT INTO fts_komentarze(rowid,tytul_artykulu,autor,tresc)
            SELECT id,tytul_artykulu,autor,tresc FROM komentarze;
        INSERT INTO fts_linie(rowid,tytul,zagadnienie,tresc)
            SELECT id,tytul,zagadnienie,tresc FROM linie;
        INSERT INTO fts_artykuly_tri(rowid,tekst) SELECT id,tekst FROM artykuly;
        INSERT INTO fts_orzeczenia_tri(rowid,teza) SELECT id,teza FROM orzeczenia;
        INSERT INTO fts_komentarze_tri(rowid,tresc) SELECT id,tresc FROM komentarze;
        INSERT INTO fts_linie_tri(rowid,tresc) SELECT id,tresc FROM linie;
    """)
    con.commit()
    cur.execute("PRAGMA optimize")
    con.execute("VACUUM")
    # Spójność PRZED podmianą — częściowy/uszkodzony build nie zastąpi działającej bazy.
    kontrola = con.execute("PRAGMA quick_check").fetchone()
    con.close()
    if not kontrola or kontrola[0] != "ok":
        tmp.unlink(missing_ok=True)
        raise RuntimeError(
            f"Budowa lex.db przerwana — PRAGMA quick_check nie przeszedł: {kontrola}")
    os.replace(tmp, wyjscie)   # atomowa podmiana dopiero po pełnym, zweryfikowanym buildzie
    return licz


def main() -> None:
    ap = argparse.ArgumentParser(description="Builder bazy Danaco LEX v2 (SQLite+FTS5)")
    ap.add_argument("--zrodlo", required=True, help="katalog bazy korpusu LEX")
    ap.add_argument("--wyjscie", default="lex.db", help="sciezka wynikowa lex.db")
    a = ap.parse_args()
    zrodlo, wyjscie = Path(a.zrodlo), Path(a.wyjscie)
    if not zrodlo.is_dir():
        sys.exit(f"BLAD: brak katalogu zrodlowego {zrodlo}")
    print(f"Budowa lex.db z: {zrodlo}")
    licz = buduj(zrodlo, wyjscie)
    rozmiar = wyjscie.stat().st_size / (1024 * 1024)
    print("\n-- PODSUMOWANIE --")
    for k, v in licz.items():
        print(f"  {k:14s}: {v:>6d}")
    print(f"  rozmiar lex.db : {rozmiar:.1f} MB")


if __name__ == "__main__":
    main()
