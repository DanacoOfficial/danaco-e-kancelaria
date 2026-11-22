#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoLexNavigator — nawigator po PEŁNEJ bazie Danaco LEX (e-kancelaria.app).

Od 07.10.2026 (decyzja właściciela): wbudowana mini-baza plugin (53 ustawy,
3 057 tez z archiwów bazy_*.tar.gz) została usunięta. Nawigator pyta wyłącznie
pełną bazę Danaco LEX przez proxy MCP e-kancelarii (`lex-baza-prawa`,
domyślnie http://127.0.0.1:8013/mcp → API LEX v2). Nie ma zapasu na lokalne
pliki: gdy baza nie odpowiada, metody zgłaszają LexNiedostepny, a status_baz()
zwraca tryb 'brak_baz', który walidatory traktują jako blokadę.

Publiczne API i kształty wyników pozostają zgodne z silnikiem 8.3.15, żeby
moduły Ratio, Audit i walidatory działały bez zmian:

    nav = LexNavigator()
    wzm = nav.wzmocnij("art. 286 § 1 k.k.", max_orzeczen=3)
    klucze = nav.znajdz_orzeczenia_dla_przepisu("art. 505 k.p.c.")
    meta = nav.meta_orzeczenia(klucze[0]); tresc = nav.wczytaj_orzeczenie(klucze[0])
    artykul = nav.pokaz_artykul("KPC", "505")

Klucz orzeczenia (dawniej ścieżka pliku .md) ma postać 'lex:<id>'.
"""

import datetime
import hashlib
import json
import os
import re
import urllib.error
import urllib.request
from typing import Optional

MCP_URL = os.environ.get("DANACO_LEX_MCP_URL", "http://127.0.0.1:8013/mcp")
LIMIT_S = float(os.environ.get("DANACO_LEX_MCP_LIMIT_S", "60"))

# Skróty aktów rozpoznawane przez walidatory (ART_PATTERN w walidatory_lex).
# Pełna baza zna wszystkie akty — lista służy tylko zgodności API.
KODEKSY = ("KC", "KPC", "KK", "KPK", "KPA", "KP", "KRO", "KSH", "KKS", "KKW",
           "PPSA", "UKSC")


class LexNiedostepny(RuntimeError):
    """Pełna baza Danaco LEX nie odpowiada — analiza nie może cytować prawa."""


class _KlientMcp:
    """Minimalny klient MCP (streamable HTTP, JSON-RPC) dla proxy lex-baza-prawa."""

    def __init__(self, url: str = MCP_URL, limit_s: float = LIMIT_S):
        self.url = url
        self.limit_s = limit_s
        self.sesja: Optional[str] = None
        self._id = 0

    def _wyslij(self, tresc: dict) -> Optional[dict]:
        naglowki = {"Content-Type": "application/json",
                    "Accept": "application/json, text/event-stream"}
        if self.sesja:
            naglowki["Mcp-Session-Id"] = self.sesja
        zadanie = urllib.request.Request(
            self.url, json.dumps(tresc).encode("utf-8"), naglowki)
        try:
            with urllib.request.urlopen(zadanie, timeout=self.limit_s) as odp:
                surowe = odp.read().decode("utf-8")
                self.sesja = odp.headers.get("Mcp-Session-Id") or self.sesja
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            raise LexNiedostepny(f"Baza Danaco LEX niedostępna ({self.url}): {e}") from e
        for linia in surowe.splitlines():
            if linia.startswith("data:"):
                surowe = linia[5:]
        return json.loads(surowe) if surowe.strip() else None

    def _polacz(self) -> None:
        self._id += 1
        self._wyslij({"jsonrpc": "2.0", "id": self._id, "method": "initialize",
                      "params": {"protocolVersion": "2025-03-26", "capabilities": {},
                                 "clientInfo": {"name": "danaco-lexai-pro", "version": "8.3.15"}}})
        self._wyslij({"jsonrpc": "2.0", "method": "notifications/initialized"})

    def narzedzie(self, nazwa: str, **argumenty) -> dict:
        if not self.sesja:
            self._polacz()
        for proba in (1, 2):
            self._id += 1
            odp = self._wyslij({"jsonrpc": "2.0", "id": self._id, "method": "tools/call",
                                "params": {"name": nazwa, "arguments": argumenty}})
            if odp and "error" in odp and proba == 1:
                # Sesja wygasła po stronie proxy — nowa sesja i jedna ponowna próba.
                self.sesja = None
                self._polacz()
                continue
            break
        if not odp or "error" in odp:
            raise LexNiedostepny(f"Narzędzie {nazwa}: {(odp or {}).get('error')}")
        wynik = odp["result"]
        if wynik.get("structuredContent") is not None:
            dane = wynik["structuredContent"]
        else:
            tekst = (wynik.get("content") or [{}])[0].get("text", "{}")
            try:
                dane = json.loads(tekst)
            except json.JSONDecodeError:
                dane = {"blad": tekst}
        if isinstance(dane, dict) and set(dane) == {"result"}:
            dane = dane["result"]
        return dane


def _status_orzeczenia(status: str) -> str:
    """Pełna baza zwraca 'obowiązujące'; silnik 8.3.15 filtruje po 'aktualna'."""
    s = (status or "").lower()
    if s.startswith("obowi") or s.startswith("aktual"):
        return "aktualna"
    return s or "aktualna"


class LexNavigator:
    """Nawigator po pełnej bazie Danaco LEX z rejestrem LEX_TRACE."""

    def __init__(self, lex_root=None, klient: Optional[_KlientMcp] = None):
        # lex_root zostaje w sygnaturze dla zgodności — pełna baza nie ma katalogu.
        self.lex_root = None
        self.zrodlo = MCP_URL
        self.pelna_baza = True
        self._klient = klient or _KlientMcp()
        self._orzeczenia: dict[str, dict] = {}
        self._linie: dict[str, dict] = {}
        self.trace: list[dict] = []
        self._trace_enabled = True

    # ─── Stan bazy ───────────────────────────────────────────────────────

    def status_baz(self) -> dict:
        """{'baza_publiczna', 'baza_chroniona', 'tryb', 'komunikat', 'lex_root', 'zrodlo'}."""
        try:
            probka = self._klient.narzedzie("lex_artykul", akt="KC", numer="1")
            dostepna = bool(probka.get("tekst")) and "blad" not in probka
            powod = "" if dostepna else str(probka.get("blad", "brak odpowiedzi"))
        except LexNiedostepny as e:
            dostepna, powod = False, str(e)
        if dostepna:
            return {'baza_publiczna': True, 'baza_chroniona': True, 'tryb': 'pelny',
                    'komunikat': 'Pełna baza Danaco LEX (proxy lex-baza-prawa, API LEX v2).',
                    'lex_root': None, 'zrodlo': self.zrodlo}
        return {'baza_publiczna': False, 'baza_chroniona': False, 'tryb': 'brak_baz',
                'komunikat': f'Pełna baza Danaco LEX niedostępna: {powod}. '
                             'Brak zapasowej bazy — cytowanie prawa zablokowane.',
                'lex_root': None, 'zrodlo': self.zrodlo}

    # ─── Normalizacja przepisu ───────────────────────────────────────────

    @staticmethod
    def normalizuj_klucz_przepisu(klucz: str) -> list[str]:
        """Warianty zapisu przepisu (superskrypt ↔ ASCII, skróty kodeksów)."""
        _SUPER_TO_ASCII = str.maketrans('¹²³⁴⁵⁶⁷⁸⁹⁰', '1234567890')
        _ASCII_TO_SUPER = {'1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵',
                           '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '0': '⁰'}
        klucz = klucz.strip()
        warianty = {klucz}
        klucz_ascii = klucz.translate(_SUPER_TO_ASCII)
        warianty.add(klucz_ascii)

        def _normalizuj(s: str) -> str:
            s = re.sub(r'\s+', ' ', s)
            s = re.sub(r'§\s*(\d)', r'§ \1', s)
            s = re.sub(r'art\.\s*', 'art. ', s, flags=re.IGNORECASE)
            return s

        norm = _normalizuj(klucz_ascii)
        warianty.add(norm)

        def _ascii_do_super(s: str) -> str:
            def zamien(m: re.Match) -> str:
                return m.group(1) + _ASCII_TO_SUPER.get(m.group(2), m.group(2))
            return re.sub(r'(\d{3,})(\d)(?=\s|§|$)', zamien, s)

        warianty.add(_ascii_do_super(norm))
        for wariant in list(warianty):
            warianty.add(re.sub(r'\bKK\b', 'k.k.', wariant))
            warianty.add(re.sub(r'\bKPK\b', 'k.p.k.', wariant))
            warianty.add(re.sub(r'\bKC\b', 'k.c.', wariant))
            warianty.add(re.sub(r'\bKPC\b', 'k.p.c.', wariant))
            warianty.add(re.sub(r'\bKPA\b', 'k.p.a.', wariant))
        return [w for w in warianty if w]

    # ─── Orzecznictwo ────────────────────────────────────────────────────

    def _zapamietaj_orzeczenie(self, rekord: dict) -> str:
        klucz = f"lex:{rekord.get('id') or rekord.get('_id') or rekord.get('sygnatura')}"
        teza = rekord.get('teza')
        self._orzeczenia[klucz] = {
            'sygnatura': rekord.get('sygnatura') or '',
            'sad': rekord.get('sad') or rekord.get('sad_typ') or '',
            'sad_typ': rekord.get('sad_typ', ''),
            'data_wyroku': rekord.get('data_wyroku') or '',
            'status': _status_orzeczenia(rekord.get('status', '')),
            'tytul': str((teza if teza and teza != 'None' else rekord.get('przypis')) or '')[:300],
            'teza': teza if teza and teza != 'None' else '',
            'lex_nr': rekord.get('identyfikator_stabilny', ''),
            'rodzaj': rekord.get('rodzaj', ''),
            'dziedzina': rekord.get('dziedzina') or '',
            'plik': klucz,
            'sciezka': klucz,
        }
        return klucz

    def znajdz_orzeczenia_dla_przepisu(self, przepis: str, limit: int = 20) -> list[str]:
        """Klucze ('lex:<id>') orzeczeń powołujących przepis — najpierw SN, potem pozostałe."""
        klucze: list[str] = []
        sn = self._klient.narzedzie("lex_szukaj_z_parametrami", zapytanie=przepis,
                                    zbiory=["orzecznictwo"], filtry={"sad_typ": "SN"})
        for r in ((sn.get("trafienia") or {}).get("orzecznictwo") or []):
            klucze.append(self._zapamietaj_orzeczenie(r))
        ogolne = self._klient.narzedzie("lex_szukaj", fraza=przepis, typ="orzeczenie",
                                        limit=max(1, min(int(limit), 50)))
        for r in ogolne.get("scalone") or []:
            klucze.append(self._zapamietaj_orzeczenie(r))
        wynik = list(dict.fromkeys(klucze))[:limit]
        self._log_trace('znajdz_orzeczenia_dla_przepisu', przepis,
                        f'OK:{len(wynik)} orzeczeń' if wynik else 'BRAK')
        for klucz in wynik:
            sygnatura = self._orzeczenia.get(klucz, {}).get('sygnatura')
            if sygnatura:
                self._log_trace('znajdz_orzeczenia.orzeczenie', sygnatura, f'{klucz} ({przepis})')
        return wynik

    def meta_orzeczenia(self, sciezka_wzgl: str) -> Optional[dict]:
        """Metadane orzeczenia wcześniej zwróconego przez wyszukiwanie albo po sygnaturze."""
        if sciezka_wzgl in self._orzeczenia:
            return self._orzeczenia[sciezka_wzgl]
        rekord = self.orzeczenie(sciezka_wzgl)
        return self._orzeczenia.get(self._zapamietaj_orzeczenie(rekord)) if rekord else None

    def orzeczenie(self, sygnatura: str) -> Optional[dict]:
        """Pełny rekord orzeczenia po sygnaturze albo None, gdy go nie ma w bazie."""
        odp = self._klient.narzedzie("lex_orzecznictwo", sygnatura=sygnatura.strip())
        if not odp or "blad" in odp or not odp.get("sygnatura"):
            self._log_trace('orzeczenie', sygnatura, 'NOT_FOUND')
            return None
        self._log_trace('orzeczenie', odp.get('sygnatura', sygnatura),
                        f"{odp.get('sad', '?')} {odp.get('data_wyroku', '')}")
        return odp

    def orzeczenie_istnieje(self, sygnatura: str) -> bool:
        return self.orzeczenie(sygnatura) is not None

    def wiernosc_cytatu(self, teza: str, sygnatura: str) -> dict:
        """Wynik lex_wiernosc_cytatu: {'status', 'podobienstwo', ...}."""
        odp = self._klient.narzedzie("lex_wiernosc_cytatu", teza_pisma=teza, sygnatura=sygnatura)
        self._log_trace('wiernosc_cytatu', sygnatura, str(odp.get('status', odp.get('blad', '?'))))
        return odp

    def wczytaj_orzeczenie(self, sciezka_wzgl: str) -> str:
        """Teza i treść orzeczenia (po kluczu 'lex:<id>' albo sygnaturze)."""
        meta = self.meta_orzeczenia(sciezka_wzgl)
        if not meta:
            return ''
        rekord = self.orzeczenie(meta['sygnatura']) or {}
        czesci = [f"{meta.get('sad', '')} — {meta.get('rodzaj', '')} z {meta.get('data_wyroku', '')}, "
                  f"sygn. {meta.get('sygnatura', '')} {meta.get('lex_nr', '')}".strip()]
        for teza in rekord.get('tezy') or ([rekord['teza']] if rekord.get('teza') else []):
            czesci.append(f"TEZA: {teza}")
        if rekord.get('tekst'):
            czesci.append(str(rekord['tekst']))
        return "\n\n".join(czesci)

    # ─── Linie orzecznicze ───────────────────────────────────────────────

    def znajdz_linie_orzecznicze_dla_przepisu(self, przepis: str) -> list[str]:
        odp = self._klient.narzedzie("lex_szukaj_z_parametrami", zapytanie=przepis, zbiory=["linie"])
        klucze = []
        for r in ((odp.get("trafienia") or {}).get("linie") or []):
            klucz = f"linia:{r.get('id') or r.get('identyfikator_stabilny') or r.get('tytul')}"
            self._linie[klucz] = r
            klucze.append(klucz)
        self._log_trace('znajdz_linie_orzecznicze_dla_przepisu', przepis,
                        f'OK:{len(klucze)} linii' if klucze else 'BRAK')
        return klucze

    def wczytaj_linie_orzecznicza(self, sciezka_wzgl: str) -> str:
        r = self._linie.get(sciezka_wzgl) or {}
        return str(r.get('tresc_pelna') or r.get('tresc') or r.get('zagadnienie') or '')

    def _parsuj_front_matter_linii(self, sciezka_wzgl: str) -> dict:
        r = self._linie.get(sciezka_wzgl) or {}
        return {'tytul': r.get('tytul') or r.get('zagadnienie', ''), 'autor': r.get('autor', ''),
                'publikator': r.get('identyfikator_stabilny', ''), 'status': 'aktualna',
                'rok': str(r.get('rok', ''))}

    # ─── Wzmocnienia ─────────────────────────────────────────────────────

    def wzmocnij(self, przepis: str, max_orzeczen: int = 3, max_linii: int = 2,
                 tylko_aktualne: bool = True, preferuj_sn: bool = True) -> list[dict]:
        """Wzmocnienia subsumpcji: orzecznictwo + linie. Kształt wyniku jak w 8.3.15."""
        wynik = []
        kandydaci = []
        for klucz in self.znajdz_orzeczenia_dla_przepisu(przepis):
            meta = self._orzeczenia.get(klucz)
            if not meta or (tylko_aktualne and meta.get('status') != 'aktualna'):
                continue
            kandydaci.append(meta)
        if preferuj_sn:
            kandydaci.sort(key=lambda m: (
                0 if (m.get('sad_typ') == 'SN' or 'najwy' in (m.get('sad') or '').lower()) else 1,
                -int(re.sub(r'\D', '', m.get('data_wyroku') or '0')[:8] or 0),
            ))
        for meta in kandydaci[:max_orzeczen]:
            wynik.append({
                'typ': 'orzeczenie', 'sygnatura': meta.get('sygnatura', ''),
                'sad': meta.get('sad', ''), 'data': meta.get('data_wyroku', ''),
                'status': meta.get('status', ''), 'tytul': meta.get('tytul', ''),
                'sciezka': meta.get('plik', ''), 'lex_nr': meta.get('lex_nr', ''),
                'rodzaj': meta.get('rodzaj', ''), 'dziedzina': meta.get('dziedzina', ''),
            })
        if max_linii:
            for klucz in self.znajdz_linie_orzecznicze_dla_przepisu(przepis)[:max_linii]:
                linia = self._parsuj_front_matter_linii(klucz)
                wynik.append({'typ': 'linia_orzecznicza', 'tytul': linia.get('tytul', klucz),
                              'autor': linia.get('autor', ''), 'publikator': linia.get('publikator', ''),
                              'status': linia.get('status', ''), 'sciezka': klucz,
                              'rok': linia.get('rok', '')})
        n_orz = sum(1 for w in wynik if w['typ'] == 'orzeczenie')
        n_lin = sum(1 for w in wynik if w['typ'] == 'linia_orzecznicza')
        self._log_trace('wzmocnij', przepis, f'OK:{n_orz} orzeczeń, {n_lin} linii')
        for w in wynik:
            if w['typ'] == 'orzeczenie' and w.get('sygnatura'):
                self._log_trace('wzmocnij.orzeczenie', w['sygnatura'],
                                f"{w.get('sad', '?')} - {w.get('tytul', '')[:60]}")
        return wynik

    # ─── Przepisy ────────────────────────────────────────────────────────

    def pokaz_artykul(self, kodeks_skrot: str, numer_art: str) -> str:
        """Brzmienie artykułu z pełnej bazy; '[Nie znaleziono ...]' gdy brak."""
        trace_args = f"{kodeks_skrot.upper()}:{numer_art}"
        numer_glowny = numer_art.split('§')[0].split('pkt')[0].split('ust')[0].strip().rstrip('.')
        odp = self._klient.narzedzie("lex_artykul", akt=kodeks_skrot.strip(), numer=numer_glowny)
        tekst = odp.get('tekst') or odp.get('tresc') if isinstance(odp, dict) else None
        if not tekst:
            self._log_trace('pokaz_artykul', trace_args, 'ARTYKUL_NOT_FOUND')
            return f"[Nie znaleziono art. {numer_art} {kodeks_skrot} w bazie Danaco LEX]"
        naglowek = f"{odp.get('cytat', '')} — {odp.get('publikator', '')} {odp.get('identyfikator_stabilny', '')}".strip()
        self._log_trace('pokaz_artykul', trace_args, f'OK:{len(tekst)} znaków')
        return f"{naglowek}\n{tekst}".strip()

    def lista_dostepnych_przepisow(self) -> list[str]:
        """Pełna baza nie ma zamkniętej listy przepisów z orzecznictwem."""
        return []

    def lista_kodeksow(self) -> list[str]:
        return sorted(KODEKSY)

    def _wczytaj_indeks(self, nazwa: str) -> dict:
        raise FileNotFoundError(f"Indeks '{nazwa}' nie istnieje — pełna baza Danaco LEX nie używa plików indeksów")

    # ─── LEX_TRACE ───────────────────────────────────────────────────────

    def _log_trace(self, metoda: str, args: str, wynik_summary: str) -> None:
        if not self._trace_enabled:
            return
        self.trace.append({
            'timestamp': datetime.datetime.now().isoformat(timespec='seconds'),
            'metoda': metoda,
            'args': args,
            'wynik_hash': hashlib.sha256(wynik_summary.encode()).hexdigest()[:16],
            'wynik_summary': wynik_summary[:120],
        })

    def get_trace(self) -> list[dict]:
        return list(self.trace)

    def reset_trace(self) -> None:
        self.trace = []

    def trace_zawiera(self, metoda: str = '', args_substring: str = '') -> bool:
        for w in self.trace:
            if metoda and w.get('metoda') != metoda:
                continue
            if args_substring and args_substring not in w.get('args', ''):
                continue
            return True
        return False


def cli():
    import argparse
    ap = argparse.ArgumentParser(description='DanacoLexNavigator — pełna baza Danaco LEX')
    ap.add_argument('--przepis', help='Przepis do wzmocnienia, np. "art. 300 § 2 k.k."')
    ap.add_argument('--artykul', help='Artykuł do wyświetlenia, format "KK:300"')
    ap.add_argument('--sygnatura', help='Orzeczenie po sygnaturze, np. "III CZP 11/22"')
    ap.add_argument('--max-orzeczen', type=int, default=3)
    ap.add_argument('--max-linii', type=int, default=2)
    ap.add_argument('--status', action='store_true', help='Stan połączenia z pełną bazą')
    ap.add_argument('--lista-kodeksow', action='store_true')
    args = ap.parse_args()
    nav = LexNavigator()
    try:
        if args.status:
            print(json.dumps(nav.status_baz(), ensure_ascii=False, indent=2))
            return 0
        if args.lista_kodeksow:
            for k in nav.lista_kodeksow():
                print(f"  {k}")
            return 0
        if args.artykul:
            if ':' not in args.artykul:
                print("Format: KODEKS:NUMER (np. KK:300)")
                return 2
            kodeks, num = args.artykul.split(':', 1)
            print(nav.pokaz_artykul(kodeks, num))
            return 0
        if args.sygnatura:
            meta = nav.meta_orzeczenia(args.sygnatura)
            print(nav.wczytaj_orzeczenie(args.sygnatura) if meta else f"Brak orzeczenia {args.sygnatura} w bazie Danaco LEX")
            return 0 if meta else 1
        if args.przepis:
            wzm = nav.wzmocnij(args.przepis, args.max_orzeczen, args.max_linii)
            if not wzm:
                print(f"Brak wzmocnień dla '{args.przepis}' w bazie Danaco LEX")
                return 0
            print(f"Wzmocnienia dla '{args.przepis}' ({len(wzm)} pozycji):")
            for i, w in enumerate(wzm, 1):
                print(f"\n[{i}] {w['typ'].upper()}")
                if w['typ'] == 'orzeczenie':
                    print(f"    {w.get('sad', '')}, sygn. {w.get('sygnatura', '')}, {w.get('data', '')}")
                    print(f"    {w.get('tytul', '')}")
                    print(f"    Status: {w.get('status', '')} · {w.get('lex_nr', '')}")
                else:
                    print(f"    {w.get('tytul', '')}")
                    print(f"    Autor: {w.get('autor', '')} · {w.get('publikator', '')}")
            return 0
    except LexNiedostepny as e:
        print(f"BŁĄD: {e}")
        return 3
    ap.print_help()
    return 0


if __name__ == '__main__':
    import sys
    sys.exit(cli())
