#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Proxy strefy przepisow e-kancelaria.app: Next.js (SSR) -> API bazy prawa LEX.

Nasluch wylacznie 127.0.0.1 — wola go tylko serwer aplikacji. Biala lista
czynnosci: przepuszcza wylacznie odczyt przepisow i orzecznictwa, nigdy
punktow zapisujacych dane. Bez stalego limitu rownoleglosci i bez kolejki (decyzja
wlasciciela 12.10.2026, rejestr § 14 pkt 1): zadanie przyjmujemy, gdy serwer ma wolna
pamiec (MemAvailable), a liczbe jednoczesnych zapytan do bazy wiaze tylko pula polaczen
klastra LEX (zob. MAKS_POLACZEN_BAZY).
"""

import json
import os
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ADRES = os.environ.get("PROXY_ADRES", "127.0.0.1")
PORT = int(os.environ.get("PROXY_PORT", "3200"))
API = os.environ.get("PROXY_API", "http://127.0.0.1:8761")
KLUCZ = os.environ.get("PROXY_KLUCZ", "")
# Jedyna granica liczby jednoczesnych zapytan: pula polaczen bazy LEX, nie limit produktu. API LEX (api_lex_v2.py)
# otwiera osobne polaczenie z klastrem na kazde zapytanie, a klaster ma max_connections 100 (udokumentowane
# w api_lex_v2.zamknij_polaczenie). Domyslne 60 zostawia ok. 40 polaczen dla pozostalych odbiorcow bazy
# (strona danaco-lex, proxy MCP, budowa). Wartosc podnosi sie razem z max_connections klastra.
MAKS_POLACZEN_BAZY = int(os.environ.get("PROXY_MAKS_POLACZEN", "60"))
# Rezerwa wolnej pamieci serwera (MemAvailable, MiB): ponizej niej proxy nie przyjmuje nowych zadan.
PAMIEC_REZERWA_MB = int(os.environ.get("PROXY_PAMIEC_REZERWA_MB", "1024"))
# Limity czasu 8/25 s (bylo 3/6 s): mediana wyszukiwania w API LEX to ~5,5 s, a odczyt
# przepisu pod obciazeniem bazy przekraczal 3 s — proxy odpowiadal 504, choc API konczylo
# prace (naprawy po audycie LEX 05.09.2026, poz. 4.1). Semafor API czeka do 30 s.
# Od 08.10.2026 (audyt, INT-07-04) limit jest CAŁKOWITY: obejmuje oczekiwanie na semafor i odpowiedź API,
# więc klient (aplikacja/src/lib/przepisy.ts: 9/26 s) dostaje odpowiedź proxy przed własnym limitem.
LIMIT_SZYBKI_S = float(os.environ.get("PROXY_LIMIT_SZYBKI", "8"))
LIMIT_SZUKAJ_S = float(os.environ.get("PROXY_LIMIT_SZUKAJ", "25"))
MIN_NA_API_S = 1.0
# Rozdzial dwoch uslug AI (P-9, § 5.2): ten proxy obsluguje WYSZUKIWARKE. Nazwa
# uslugi wchodzi do kazdego wiersza dziennika, zeby zuzycia wyszukiwarki nie
# dalo sie pomylic z zuzyciem analizy prawnej, ktora idzie proxy na 3100.
USLUGA = os.environ.get("PROXY_USLUGA", "wyszukiwarka")
DZIENNIK = os.environ.get("PROXY_DZIENNIK", "")


def pamiec_wystarczy() -> bool:
    """Czy serwer ma wolna pamiec na kolejne zadanie (brak odczytu /proc/meminfo = tak). Jak w services/e-kancelaria/analysis-proxy/analysis_proxy.py."""
    try:
        with open("/proc/meminfo", encoding="ascii") as plik:
            for wiersz in plik:
                if wiersz.startswith("MemAvailable:"):
                    return int(wiersz.split()[1]) // 1024 >= PAMIEC_REZERWA_MB
    except (OSError, ValueError, IndexError):
        return True
    return True


def zapisz(wiersz: str) -> None:
    """Dziennik uslugi. Do 07.09.2026 sciezka byla w konfiguracji, a kod do niej
    nie pisal — zuzycie proxy przepisow nie zostawialo sladu poza dziennikiem
    systemowym. Blad zapisu nie moze przerwac obslugi zadania."""
    if not DZIENNIK:
        return
    try:
        os.makedirs(os.path.dirname(DZIENNIK), exist_ok=True)
        with open(DZIENNIK, "a", encoding="utf-8") as f:
            f.write(f"{time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())} usluga={USLUGA} {wiersz}\n")
    except OSError:
        pass

# Biala lista: czynnosc -> (sciezka API, limit czasu). Nic poza nia nie przechodzi.
CZYNNOSCI = {
    "artykul":     ("/artykul", LIMIT_SZYBKI_S),
    "metryka":     ("/aktualnosc", LIMIT_SZYBKI_S),
    "komentarz":   ("/komentarz", LIMIT_SZYBKI_S),
    "orzeczenie":  ("/eksport", LIMIT_SZYBKI_S),
    "orzeczenie_pelne": ("/orzeczenie", LIMIT_SZYBKI_S),
    "orzecznictwo":("/orzecznictwo", LIMIT_SZUKAJ_S),
    "szukaj":      ("/szukaj", LIMIT_SZUKAJ_S),
    "pakiet":      ("/pakiet", LIMIT_SZUKAJ_S),
    "stan":        ("/stan", LIMIT_SZYBKI_S),
    # Linia orzecznicza (SPEC wyszukiwarki 11.2, 05.09.2026): graf cytowan liczony
    # na zywo dla frazy. Obie trasy sa wylacznie odczytem, jak reszta bialej listy.
    "linia_orzecznicza": ("/linia_orzecznicza", LIMIT_SZUKAJ_S),
    "cytowane_przez":    ("/cytowane_przez", LIMIT_SZUKAJ_S),
}

# Pula polaczen bazy (nie limit produktu): zadanie czeka na wolne polaczenie najwyzej do konca swojego terminu.
_semafor_bazy = threading.BoundedSemaphore(MAKS_POLACZEN_BAZY)


class Obsluga(BaseHTTPRequestHandler):
    server_version = "DanacoLexProxy/1.0"

    def log_message(self, format, *args):
        print("przepisy-proxy %s - %s" % (self.address_string(), format % args), flush=True)

    def _odp(self, kod, ladunek):
        tresc = json.dumps(ladunek, ensure_ascii=False).encode("utf-8")
        self.send_response(kod)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(tresc)))
        self.end_headers()
        self.wfile.write(tresc)

    def do_GET(self):
        if self.path.rstrip("/") == "/stan":
            self._przekaz("stan", {})
        else:
            self._odp(404, {"ok": False, "kod": "nieznana_sciezka"})

    def do_POST(self):
        czynnosc = self.path.strip("/").split("/")[-1]
        if czynnosc not in CZYNNOSCI:
            self._odp(404, {"ok": False, "kod": "poza_bialą_listą"})
            return
        try:
            dlugosc = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            dlugosc = -1
        # Nienumeryczny albo ujemny Content-Length konczyl watek wyjatkiem (BEZ-7).
        if dlugosc < 0 or dlugosc > 20_000:
            self._odp(413, {"ok": False, "kod": "zly_rozmiar"})
            return
        try:
            dane = json.loads(self.rfile.read(dlugosc) or b"{}")
        except json.JSONDecodeError:
            self._odp(400, {"ok": False, "kod": "zly_json"})
            return
        self._przekaz(czynnosc, dane)

    def _zajmij(self, czynnosc, koniec: float) -> bool:
        """Wolna pamięć serwera i miejsce w puli połączeń bazy w ramach całkowitego terminu żądania; False = już odpowiedziano 503."""
        if not pamiec_wystarczy():
            zapisz(f"czynnosc={czynnosc} kod=brak_pamieci")
            self._odp(503, {"ok": False, "kod": "baza_obciazona"})
            return False
        zajete = _semafor_bazy.acquire(blocking=True, timeout=max(0.0, koniec - time.monotonic() - MIN_NA_API_S))
        if not zajete:
            zapisz(f"czynnosc={czynnosc} kod=pula_polaczen_wyczerpana")
            self._odp(503, {"ok": False, "kod": "baza_obciazona"})
        return zajete

    def _przekaz(self, czynnosc, dane):
        sciezka, limit = CZYNNOSCI[czynnosc]
        koniec = time.monotonic() + limit
        if not self._zajmij(czynnosc, koniec):
            return
        start = time.time()
        try:
            zad = urllib.request.Request(
                f"{API}{sciezka}",
                data=json.dumps(dane).encode("utf-8"),
                headers={"Content-Type": "application/json",
                         "X-Danaco-Klucz": KLUCZ,
                         "User-Agent": "danaco-przepisy-proxy"},
                method="POST" if czynnosc != "stan" else "GET",
            )
            if czynnosc == "stan":
                zad = urllib.request.Request(f"{API}/stan",
                                             headers={"X-Danaco-Klucz": KLUCZ,
                                                      "User-Agent": "danaco-przepisy-proxy"})
            with urllib.request.urlopen(zad, timeout=max(MIN_NA_API_S, koniec - time.monotonic())) as o:
                tresc = json.loads(o.read())
                zapisz(f"czynnosc={czynnosc} kod={o.status} czas_ms={int((time.time() - start) * 1000)}")
                self._odp(o.status, {"ok": True, "dane": tresc})
        except urllib.error.HTTPError as blad:
            zapisz(f"czynnosc={czynnosc} kod=api_odrzucilo status={blad.code}")
            self._odp(blad.code, {"ok": False, "kod": "api_odrzucilo"})
        except ValueError:
            # Odpowiedź API, która nie jest JSON-em, to nie przekroczony czas.
            zapisz(f"czynnosc={czynnosc} kod=zla_odpowiedz_api czas_ms={int((time.time() - start) * 1000)}")
            self._odp(502, {"ok": False, "kod": "zla_odpowiedz_api"})
        except Exception:
            zapisz(f"czynnosc={czynnosc} kod=przekroczony_czas czas_ms={int((time.time() - start) * 1000)}")
            self._odp(504, {"ok": False, "kod": "przekroczony_czas"})
        finally:
            _semafor_bazy.release()


def main():
    if not KLUCZ:
        raise SystemExit("Brak PROXY_KLUCZ — usluga nie startuje.")
    serwer = ThreadingHTTPServer((ADRES, PORT), Obsluga)
    print(f"proxy przepisow ({USLUGA}): {ADRES}:{PORT} -> {API}, pula polaczen {MAKS_POLACZEN_BAZY}", flush=True)
    zapisz(f"start port={PORT} api={API}")
    serwer.serve_forever()


if __name__ == "__main__":
    main()
