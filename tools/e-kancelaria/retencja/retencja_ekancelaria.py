#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Retencja danych e-kancelaria.app na serwerze (RODO), zgodnie z Polityką prywatności § 9 ust. 2.

Usuwa po upływie okresu: wyniki, przebiegi i katalogi spraw engine, transkrypty CLI, pliki PDF,
trwały stan proxy analiz oraz rotowane dzienniki dostępu Caddy. Bez argumentów działa w trybie próbnym i niczego nie kasuje;
usuwanie wymaga --wykonaj. Kod wyjścia 0 = bez błędów, 1 = błąd co najmniej jednego wpisu.
Bezpieczniki: okres co najmniej 7 dni, dowiązania pomijane, wpis spoza katalogu celu (po rozwinięciu
ścieżki) nigdy nie jest usuwany. Instalacja: /usr/local/sbin/ekancelaria-retention.py (instaluj-infrastrukture.sh).
"""
import argparse
import fnmatch
import json
import os
import shutil
import sys
import time
from dataclasses import dataclass

DZIEN = 86400
DNI_TRESC = 30
DNI_DZIENNIKI = 90
DNI_MINIMUM = 7


@dataclass
class Cel:
    nazwa: str
    korzen: str
    rodzaj: str  # pliki | katalogi | drzewo | dzienniki
    dni: int
    wzorzec: str = "*"


def cele_domyslne(dni_tresc: int = DNI_TRESC, dni_dzienniki: int = DNI_DZIENNIKI, fs: str = "/") -> list:
    """Cele retencji; fs pozwala wskazać inny korzeń systemu plików (testy)."""
    fs = os.path.realpath(fs)

    def sc(p):
        return os.path.join(fs, p.lstrip("/"))

    engine = sc("/danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine")
    staging = sc("/danaco-server/danaco-projects/danaco-e-kancelaria/environments/staging/data/engine")
    cele = [
        Cel("wyniki_engine", f"{engine}/wyniki", "pliki", dni_tresc),
        Cel("przebiegi_engine", f"{engine}/przebiegi", "pliki", dni_tresc),
        Cel("sprawy_crs", f"{engine}/crs/sprawy", "katalogi", dni_tresc),
        # Akta są sprzątane w finally po biegu; retencja domyka przerwane procesy/restarty.
        Cel("akta_crs", f"{engine}/crs/akta", "katalogi", dni_tresc),
        # Staging Danaco Core LexAI Pro: te same rodzaje danych biegów w osobnym katalogu.
        Cel("wyniki_staging", f"{staging}/wyniki", "pliki", dni_tresc),
        Cel("przebiegi_staging", f"{staging}/przebiegi", "pliki", dni_tresc),
        Cel("sprawy_crs_staging", f"{staging}/crs/sprawy", "katalogi", dni_tresc),
        Cel("akta_crs_staging", f"{staging}/crs/akta", "katalogi", dni_tresc),
        # Pamięć PDF witryny: <katalog>/<id sprawy>/<rodzaj>-<klucz>.pdf i znaczniki .usuniete/ (lib/dokumenty-pdf.ts).
        Cel("dokumenty_pdf", sc("/danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/witryna/dokumenty-pdf"), "drzewo", dni_tresc),
        # Trwały stan proxy analiz (PROXY_KATALOG_STANU): zlecenia i wyniki z danymi klienta; wpis starszy
        # niż okres treści nie zostanie już doręczony (proxy ponawia doręczenie najwyżej 48 h).
        Cel("proxy_przyjete", sc("/danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/analysis-proxy/przyjete"), "pliki", dni_tresc),
        Cel("proxy_dostawy", sc("/danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/analysis-proxy/dostawy"), "pliki", dni_tresc),
        Cel("proxy_odrzucone", sc("/danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/analysis-proxy/odrzucone"), "pliki", dni_tresc),
        Cel("dziennik_caddy", sc("/danaco-server/danaco-services/logs/danaco-e-kancelaria/production/caddy"), "dzienniki",
            dni_dzienniki, "e-kancelaria.access-*.log*"),
    ]
    # Transkrypty sesji CLI leżą w profilach kont (katalog z plikiem oauth-token); sam token i ustawienia zostają.
    try:
        profile = sorted(os.listdir(engine))
    except OSError:
        profile = []
    for profil in profile:
        katalog = os.path.join(engine, profil)
        if os.path.isfile(os.path.join(katalog, "oauth-token")) and os.path.isdir(os.path.join(katalog, "projects")):
            cele.append(Cel(f"transkrypty_cli:{profil}", os.path.join(katalog, "projects"), "drzewo", dni_tresc))
    return cele


def wiek_wpisu(sciezka: str) -> float:
    """Czas ostatniej zmiany: pliku albo najnowszego pliku w katalogu (katalog roboczy sprawy zmienia się w trakcie biegu)."""
    najnowszy = os.lstat(sciezka).st_mtime
    if os.path.isdir(sciezka) and not os.path.islink(sciezka):
        for katalog, podkatalogi, pliki in os.walk(sciezka):
            for nazwa in podkatalogi + pliki:
                try:
                    najnowszy = max(najnowszy, os.lstat(os.path.join(katalog, nazwa)).st_mtime)
                except FileNotFoundError:
                    continue
    return najnowszy


def rozmiar(sciezka: str) -> int:
    if os.path.isfile(sciezka) or os.path.islink(sciezka):
        return os.lstat(sciezka).st_size
    suma = 0
    for katalog, _, pliki in os.walk(sciezka):
        for nazwa in pliki:
            try:
                suma += os.lstat(os.path.join(katalog, nazwa)).st_size
            except FileNotFoundError:
                continue
    return suma


def w_katalogu(sciezka: str, korzen_rzeczywisty: str) -> bool:
    """Ścieżka po rozwinięciu leży wewnątrz katalogu celu (ochrona przed ucieczką poza katalog danych)."""
    return os.path.realpath(sciezka).startswith(korzen_rzeczywisty + os.sep)


def wygasle_wpisy(cel: Cel, teraz: float) -> list:
    """Wpisy celu starsze niż okres; dowiązania symboliczne są pomijane, nigdy nie podążamy za nimi."""
    prog = teraz - cel.dni * DZIEN
    wynik = []
    if not os.path.isdir(cel.korzen) or os.path.islink(cel.korzen):
        return wynik
    korzen = os.path.realpath(cel.korzen)
    # Katalog celu za dowiązaniem na dowolnym poziomie ścieżki nie jest przetwarzany.
    if korzen != os.path.abspath(cel.korzen):
        return wynik
    if cel.rodzaj == "drzewo":
        for katalog, podkatalogi, pliki in os.walk(cel.korzen):
            podkatalogi[:] = [d for d in podkatalogi if not os.path.islink(os.path.join(katalog, d))]
            for nazwa in pliki:
                sciezka = os.path.join(katalog, nazwa)
                if not os.path.islink(sciezka) and w_katalogu(sciezka, korzen) and wiek_wpisu(sciezka) < prog:
                    wynik.append(sciezka)
        return wynik
    for wpis in sorted(os.scandir(cel.korzen), key=lambda w: w.name):
        if wpis.is_symlink() or not fnmatch.fnmatch(wpis.name, cel.wzorzec):
            continue
        if os.path.dirname(os.path.realpath(wpis.path)) != korzen:
            continue
        if cel.rodzaj == "katalogi" and not wpis.is_dir(follow_symlinks=False):
            continue
        if cel.rodzaj in ("pliki", "dzienniki") and not wpis.is_file(follow_symlinks=False):
            continue
        if wiek_wpisu(wpis.path) < prog:
            wynik.append(wpis.path)
    return wynik


def usun_puste_katalogi(korzen: str) -> int:
    usuniete = 0
    for katalog, _, _ in os.walk(korzen, topdown=False):
        if katalog != korzen and not os.path.islink(katalog) and not os.listdir(katalog):
            os.rmdir(katalog)
            usuniete += 1
    return usuniete


def przetworz(cel: Cel, teraz: float, wykonaj: bool) -> dict:
    try:
        wpisy = wygasle_wpisy(cel, teraz)
    except OSError as blad:
        return {"cel": cel.nazwa, "kandydaci": 0, "usuniete": 0, "bajty": 0, "wpisy": [],
                "bledy": [f"{cel.korzen}: {blad.strerror or blad}"]}
    wynik = {"cel": cel.nazwa, "kandydaci": len(wpisy), "usuniete": 0, "bajty": 0, "bledy": [], "wpisy": [os.path.basename(w) for w in wpisy]}
    for sciezka in wpisy:
        try:
            bajty = rozmiar(sciezka)
            if wykonaj:
                shutil.rmtree(sciezka) if os.path.isdir(sciezka) else os.remove(sciezka)
                wynik["usuniete"] += 1
            wynik["bajty"] += bajty
        except FileNotFoundError:
            continue
        except OSError as blad:
            wynik["bledy"].append(f"{os.path.basename(sciezka)}: {blad.strerror or blad}")
    if wykonaj and cel.rodzaj == "drzewo" and os.path.isdir(cel.korzen):
        usun_puste_katalogi(cel.korzen)
    return wynik


def uruchom(cele: list, wykonaj: bool, teraz: float = None) -> list:
    teraz = time.time() if teraz is None else teraz
    return [przetworz(cel, teraz, wykonaj) for cel in cele]


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description="Retencja danych e-kancelaria.app (RODO)")
    p.add_argument("--wykonaj", action="store_true", help="usuń wygasłe wpisy (bez tego: tryb próbny)")
    p.add_argument("--dni", type=int, default=int(os.environ.get("RETENCJA_DNI", DNI_TRESC)), help="okres dla treści spraw")
    p.add_argument("--dni-dzienniki", type=int, default=int(os.environ.get("RETENCJA_DNI_DZIENNIKI", DNI_DZIENNIKI)))
    p.add_argument("--szczegoly", action="store_true", help="w trybie próbnym wypisz nazwy wpisów")
    p.add_argument("--json", action="store_true", help="wynik jako JSON")
    p.add_argument("--fs", default="/", help=argparse.SUPPRESS)
    a = p.parse_args(argv)
    if a.dni < DNI_MINIMUM or a.dni_dzienniki < DNI_MINIMUM:
        print(f"okres musi wynosić co najmniej {DNI_MINIMUM} dni", file=sys.stderr)
        return 2
    wyniki = uruchom(cele_domyslne(a.dni, a.dni_dzienniki, a.fs), a.wykonaj)
    if a.json:
        print(json.dumps({"tryb": "wykonaj" if a.wykonaj else "proba", "wyniki": wyniki}, ensure_ascii=False))
    else:
        print("tryb:", "WYKONAJ (usuwanie)" if a.wykonaj else "PRÓBA (nic nie jest usuwane)")
        for w in wyniki:
            print(f"[{w['cel']}] kandydaci={w['kandydaci']} usuniete={w['usuniete']} bajty={w['bajty']}")
            if a.szczegoly and not a.wykonaj:
                for nazwa in w["wpisy"]:
                    print("   ", nazwa)
            for blad in w["bledy"]:
                print("   BŁĄD", blad, file=sys.stderr)
    return 1 if any(w["bledy"] for w in wyniki) else 0


if __name__ == "__main__":
    sys.exit(main())
