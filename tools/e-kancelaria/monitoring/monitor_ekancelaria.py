#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Monitor stanu e-kancelaria.app na danaco-server (od 07.10.2026, po przeprowadzce).

Dwa tryby, oba jako root:
- pełny (danaco-e-kancelaria-monitor.timer, co 15 min): wszystkie kontrole; alarm pocztą przez lokalny serwer Stalwart,
  ten sam alarm najwyżej raz na 6 h;
- szybki (--szybka, danaco-e-kancelaria-monitor-fast.timer, co minutę): awarie, które mają dać alarm krytyczny z powiadomieniem
  push (proxy, generator PDF, usługa analiz, kolejka, błędy biegów, próbny bieg /asystent, zawieszone sprawy). Awaria liczy się
  po PROG_POTWIERDZEN kolejnych nieudanych przebiegach; wynik trafia do danaco-diagnostic przez PLIK_DIAGNOSTYKI.
"""

import datetime
import fcntl
import json
import os
import shutil
import smtplib
import ssl
import subprocess
import time
import urllib.request
from email.message import EmailMessage

STAN = "/danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/monitor"
NADAWCA = "noreply@danaco-group.pl"
ODBIORCA = "dnaharnowicz@danaco-group.pl"
HASLO_NADAWCY = "/etc/danaco/secrets/danaco-mail/hotmail/noreply.password"
CISZA_S = 6 * 3600
PROG_CERT_DNI = 21
PROG_DYSK_PROC = 90
PROG_DESKRYPTORY = 900
# Kontrola kont CLI kosztuje wywołanie modelu, więc najwyżej raz na 6 h.
ODSTEP_KONT_S = 6 * 3600
# Próbny bieg czatu przez usługę engine (sandbox bwrap, konto, model): 07.10.2026 bieg padał przez 24 min
# (22:29–22:53 UTC, „bwrap: execvp claude”), a /stan i kontrola kont poza sandbox tego nie widziały. Co 15 min, bo każdy
# bieg zużywa limit konta Claude: najwyżej 96 krótkich biegów na dobę rozłożonych na konta engine, a udany bieg klienta
# zastępuje próbny (wtedy próbnego nie ma). Po nieudanym biegu kolejny już za minutę (potwierdzenie), potem co 5 min.
ODSTEP_BIEGU_S = 900
ODSTEP_BIEGU_PO_BLEDZIE_S = 300
ASYSTENT_ENGINE = "http://127.0.0.1:8792/asystent"
_KAT_SEKRETOW = "/etc/danaco/secrets/e-kancelaria-app"
# Plik sekretów usługi analiz (nazwa pliku bez zmian w P10.3; dawne nazwy -engine/-silnik usunięte po przełączeniu).
ENV_ANALIZ_CLI = f"{_KAT_SEKRETOW}/ekancelaria-analysis-service.env"
_KAT_KONFIGURACJI = "/danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/config"
# ścieżki danych (bez sekretów); wartości z tego pliku wygrywają; dawna nazwa pliku do końca przełączenia (E13)
ENV_SCIEZKI_ENGINE = next((p for p in (f"{_KAT_KONFIGURACJI}/sciezki-engine.env", f"{_KAT_KONFIGURACJI}/sciezki-silnik.env")
                           if os.path.exists(p)), f"{_KAT_KONFIGURACJI}/sciezki-engine.env")
# Wiersz polecenia kontroli kont (program, model, ustawienia, zmienne) pochodzi z config Code CLI w danaco-config.
CODE_CLI = "/usr/local/sbin/danaco-code-cli"
CONFIG_KONTROLI_KONT = "e-kancelaria/kontrola-kont"
PYTANIE_KONTROLNE = "Odpowiedz jednym słowem: ok"
ZAPAS_JEDNOSTKI_S = 30
# Cykliczna kontrola Search Console (danaco-e-kancelaria-gsc-check.timer: 08:20 UTC + do 10 min) zapisuje kontrola-RRRR-MM-DD.json;
# po 10:30 UTC brak dzisiejszego pliku albo jednostka w stanie failed oznacza, że kontrola (i zgłoszenia Indexing API) nie ruszyła.
KATALOG_GSC = "/danaco-server/danaco-services/logs/danaco-e-kancelaria/production/gsc"
JEDNOSTKA_GSC = "danaco-e-kancelaria-gsc-check.service"
GODZINA_KONTROLI_GSC = (10, 30)
STAN_ENGINE = "http://127.0.0.1:8792/stan"
STAN_GENERATORA = "http://127.0.0.1:3500/stan"
# Osobny engine LexArena (arena wielu agentów; port 8798, własne konta z tej samej puli co engine analiz).
STAN_LEXARENY = "http://127.0.0.1:8798/stan"
# Generator PDF liczy tylko własne błędy składu (500); już jeden oznacza dokument, którego klient nie dostał.
PROG_BLEDOW_GENERATORA = 1
# Dziennik zdarzeń Workera: błędy serwera (5xx i wyjątki) w ostatniej godzinie.
PROG_BLEDOW_WORKERA = 5
OKNO_BLEDOW_WORKERA_S = 3600
ENV_WITRYNY = "/etc/danaco/secrets/e-kancelaria-app/ekancelaria.env"
WORKER = "https://api.e-kancelaria.app"
_KAT_DZIENNIKOW = "/danaco-server/danaco-services/logs/danaco-e-kancelaria/production"
# Dziennik proxy analiz: nazwa według słownika, a do końca przełączenia (E13) także dawne nazwy i katalog `mosty`.
DZIENNIK_PROXY = next((p for p in (f"{_KAT_DZIENNIKOW}/proxy/ekancelaria-analysis-proxy.log",
                                   f"{_KAT_DZIENNIKOW}/proxy/ekancelaria-engine-proxy.log",
                                   f"{_KAT_DZIENNIKOW}/mosty/ekancelaria-most.log") if os.path.exists(p)),
                      f"{_KAT_DZIENNIKOW}/proxy/ekancelaria-analysis-proxy.log")
# Sprawy: monitor Workera ponawia bieg po 35 min, więc 40 min w analyzing to już zawieszenie.
PROG_ANALYZING_MIN = 40
# Opłacona sprawa rusza w ciągu sekund; 15 min w "paid" znaczy, że zlecenie nie wyszło.
PROG_PAID_MIN = 15
OKNO_BLEDOW_S = 24 * 3600
PROG_SWAP_PROC = 90
PROG_RESTART_DNI = 3
# Bieg --test-run niczego nie zapisuje: ani znaczników ciszy, ani stanu restartów, ani kontroli kont CLI.
TEST_RUN = False

ADRESY = {
    "strona główna": "https://e-kancelaria.app/",
    "api zdrowia": "https://e-kancelaria.app/api/health",
    "ikona iOS": "https://e-kancelaria.app/apple-icon",
    "Worker": "https://api.e-kancelaria.app/health",
    "proxy analiz": "https://e-kancelaria.app/engine/stan",
    "robots.txt": "https://e-kancelaria.app/robots.txt",
    "mapa witryny": "https://e-kancelaria.app/sitemap-index.xml",
}
DOMENY_CERT = ("e-kancelaria.app", "www.e-kancelaria.app", "api.e-kancelaria.app")
PRZEPISY = {
    "KC art. 415": "https://e-kancelaria.app/przepisy/kodeks-cywilny/art-415",
    "KRO art. 138": "https://e-kancelaria.app/przepisy/kodeks-rodzinny-i-opiekunczy/art-138",
    "KPC art. 187": "https://e-kancelaria.app/przepisy/kodeks-postepowania-cywilnego/art-187",
}
USLUGI = [
    "e-kancelaria", "danaco-e-kancelaria-analysis-proxy", "danaco-e-kancelaria-przepisy-proxy", "danaco-e-kancelaria-instytucje-proxy",
    "danaco-e-kancelaria-analysis-service", "danaco-e-kancelaria-lexarena", "danaco-e-kancelaria-pdf-generator", "danaco-lex-mcp-ekancelaria", "danaco-lex-api", "danaco-lex-query",
    "danaco-lex-repo", "danaco-caddy", "danaco-postgresql-18",
]
# Dawne nazwy jednostek: usługa liczy się jako działająca, gdy działa jednostka pod nową albo pod dawną nazwą.
# Jednostki e-kancelarii mają od P10.3 (14.10.2026) wyłącznie nazwy danaco-e-kancelaria-* (jedno okno, bez aliasów).
DAWNE_NAZWY = {
    "danaco-lex-mcp-ekancelaria": ("danaco-lex-most-ekancelaria",),
    "danaco-lex-query": ("danaco-lex-zapytania",),
}


def jednostka_czynna(nazwa):
    """Nazwa działającej jednostki (nowa albo dawna) lub None, gdy żadna nie działa."""
    for n in (nazwa, *DAWNE_NAZWY.get(nazwa, ())):
        if systemctl("is-active", n) == "active":
            return n
    return None
# Zapytanie wzorcowe: od 15.09 do 07.10.2026 wyszukiwarka zwracała tu losowe przepisy.
WZORZEC_SZUKANIA = ("zasiedzenie nieruchomości", "KC", "art. 172")


def pobierz(adres, cialo=None, limit=25, naglowki=None):
    dane = json.dumps(cialo).encode() if cialo is not None else None
    zad = urllib.request.Request(adres, data=dane, headers={"Content-Type": "application/json",
                                                            "User-Agent": "ekancelaria-monitor", **(naglowki or {})})
    try:
        with urllib.request.urlopen(zad, timeout=limit) as odp:
            return odp.status, odp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as blad:
        # N3 (23.10.2026): treść błędu niesie kod i opis engine (np. 503 z /asystent) — trafia do alarmu.
        try:
            return blad.code, blad.read(20_000).decode("utf-8", "replace")
        except OSError:
            return blad.code, ""
    except Exception as blad:  # noqa: BLE001 — każdy błąd sieci to „brak odpowiedzi”
        return 0, str(blad)


def systemctl(*arg):
    return subprocess.run(["systemctl", *arg], capture_output=True, text=True).stdout.strip()


def kontrola_http(sprawy):
    zle = []
    for nazwa, adres in ADRESY.items():
        kod, _ = pobierz(adres)
        if kod != 200:
            zle.append(f"{nazwa} → {kod or 'brak odpowiedzi'}")
    if zle:
        sprawy.append(("http", "Punkty końcowe nie odpowiadają 200: " + ", ".join(zle) + "."))
    # Kod 200 z pamięci podręcznej ukrywa martwe zaplecze LEX; ?kontrola= ją omija.
    bez_tresci = [n for n, a in PRZEPISY.items()
                  if "baza Danaco LEX" not in pobierz(f"{a}?kontrola={int(time.time())}")[1]]
    if bez_tresci:
        sprawy.append(("przepisy", "Strefa przepisów bez treści (zaplecze LEX): " + ", ".join(bez_tresci) + "."))


def kontrola_wyszukiwarki(sprawy):
    fraza, akt, oznaczenie = WZORZEC_SZUKANIA
    kod, tresc = pobierz("http://127.0.0.1:3200/szukaj", {"zapytanie": fraza, "zakres": "przepisy", "liczba": 5})
    try:
        wyniki = json.loads(tresc)["dane"]["scalone"]
    except (ValueError, KeyError, TypeError):
        sprawy.append(("szukaj", f"Wyszukiwarka przepisów nie odpowiada poprawnie (HTTP {kod})."))
        return
    trafione = any(w.get("akt_skrot") == akt and w.get("oznaczenie") == oznaczenie for w in wyniki[:3])
    if not trafione:
        pierwsze = ", ".join(f"{w.get('akt_skrot')} {w.get('oznaczenie')}" for w in wyniki[:3]) or "brak"
        sprawy.append(("szukaj", f"Wyszukiwarka: „{fraza}” nie zwraca {akt} {oznaczenie} w pierwszej trójce "
                                 f"(jest: {pierwsze}). Sprawdź pakiet_z_uslugi w api_lex_v2.py."))


def kontrola_uslug(sprawy):
    czynne = {u: jednostka_czynna(u) for u in USLUGI}
    martwe = [u for u in USLUGI if czynne[u] is None]
    if martwe:
        sprawy.append(("uslugi", "Usługi nie działają: " + ", ".join(martwe) + "."))
    plik = os.path.join(STAN, "restarty.json")
    try:
        poprzednio = json.load(open(plik))
    except (OSError, ValueError):
        poprzednio = {}
    teraz, wzrosty = {}, []
    for u in USLUGI:
        try:
            teraz[u] = int(systemctl("show", czynne[u] or u, "-p", "NRestarts", "--value") or 0)
        except ValueError:
            continue
        if u in poprzednio and teraz[u] > poprzednio[u]:
            wzrosty.append(f"{u} +{teraz[u] - poprzednio[u]}")
    if not TEST_RUN:
        json.dump(teraz, open(plik, "w"))
    if wzrosty:
        sprawy.append(("restarty", "Samoczynne restarty od ostatniej kontroli: " + ", ".join(wzrosty) + "."))
    pid = systemctl("show", "-p", "MainPID", "--value", "danaco-lex-api")
    if pid and pid != "0":
        try:
            fd = len(os.listdir(f"/proc/{pid}/fd"))
        except OSError:
            fd = 0
        if fd >= PROG_DESKRYPTORY:
            sprawy.append(("deskryptory", f"danaco-lex-api ma {fd} otwartych deskryptorów (próg {PROG_DESKRYPTORY})."))


def kontrola_plugin(sprawy):
    kod, tresc = pobierz("http://127.0.0.1:8792/stan")
    try:
        stan = json.loads(tresc)
    except ValueError:
        stan = {}
    plugin = stan.get("plugin")
    kolejka = (stan.get("licznik") or {}).get("w_kolejce", 0)
    if kolejka >= 4:
        sprawy.append(("kolejka", f"W kolejce engine czeka {kolejka} analiz — klienci czekają ponad obiecany czas."))
    if not plugin:
        sprawy.append(("plugin", f"Engine analiz nie widzi plugin Danaco Core CRS (HTTP {kod}) — analizy są odrzucane."))
    try:
        serwery = json.load(open("/etc/danaco/secrets/e-kancelaria-app/mcp-lex-ekancelaria.json")).get("mcpServers", {})
    except (OSError, ValueError):
        serwery = {}
    # Od plugin 0.6.6 (07.10.2026) jedynym serwerem MCP analiz jest pełna baza LEX; danaco-core usunięty celowo.
    brak = [n for n in ("lex-baza-prawa",) if n not in serwery]
    if brak:
        sprawy.append(("mcp", "W konfiguracji MCP analiz brakuje serwerów: " + ", ".join(brak) + "."))


def czas_pl(sekundy):
    minuty = max(1, int(sekundy // 60))
    return f"{minuty // 60} h {minuty % 60} min" if minuty >= 60 else f"{minuty} min"


def kontrola_generatora(sprawy):
    """Generator PDF (127.0.0.1:3500): odpowiada na /stan i nie zgłasza nowych błędów składu."""
    kod, tresc = pobierz(STAN_GENERATORA, limit=10)
    try:
        stan = json.loads(tresc)
    except ValueError:
        stan = {}
    if kod != 200 or not stan.get("ok"):
        sprawy.append(("generator-pdf", f"Generator PDF nie odpowiada poprawnie na /stan (HTTP {kod or 'brak odpowiedzi'}) "
                                        "— klienci nie dostaną raportu ani pisma w PDF."))
        return
    if not stan.get("sekret_ustawiony"):
        sprawy.append(("generator-pdf-sekret", "Generator PDF działa bez sekretu — odrzuca każde zlecenie składu."))
    bledy, czas_pracy = int((stan.get("licznik") or {}).get("bledy", 0)), int(stan.get("czas_pracy_s", 0))
    plik = os.path.join(STAN, "generator.json")
    try:
        with open(plik, encoding="utf-8") as f:
            poprzednio = json.load(f)
    except (OSError, ValueError):
        poprzednio = None
    if poprzednio is not None:
        # Licznik zeruje się z restartem usługi (krótszy czas pracy): wtedy liczą się wszystkie błędy od startu.
        baza = poprzednio.get("bledy", 0) if czas_pracy >= poprzednio.get("czas_pracy_s", 0) else 0
        if bledy - baza >= PROG_BLEDOW_GENERATORA:
            sprawy.append(("generator-pdf-bledy", f"Generator PDF zgłosił {bledy - baza} błąd(ów) składu od ostatniej kontroli "
                                                  "(dziennik: /danaco-server/danaco-services/logs/danaco-e-kancelaria/production/generator-pdf/)."))
    if not TEST_RUN:
        with open(plik, "w", encoding="utf-8") as f:
            json.dump({"bledy": bledy, "czas_pracy_s": czas_pracy}, f)


def kontrola_limitow_kont(sprawy):
    """Limity kont Claude Code engine: alarm, gdy większość kont głównych jest na cooldown (limit albo odmowa konta)."""
    _, tresc = pobierz(STAN_ENGINE, limit=10)
    try:
        konta = [k for k in json.loads(tresc)["profile"] if not k.get("rezerwa")]
    except (ValueError, KeyError, TypeError):
        return  # brak odpowiedzi engine zgłasza kontrola_plugin
    wyczerpane = [k for k in konta if k.get("cooldown_s", 0) > 0]
    if not konta or len(wyczerpane) * 2 <= len(konta):
        return
    powody = {"limit": "limit użycia", "konto": "odmowa konta"}
    opis = "; ".join(f"{k['konto']} ({powody.get(k.get('powod'), 'cooldown')}, jeszcze {czas_pl(k['cooldown_s'])})"
                     for k in wyczerpane)
    if len(wyczerpane) == len(konta):
        sprawy.append(("konta-limity-wszystkie", f"Wszystkie {len(konta)} konta Claude Code engine analiz są wyczerpane: {opis}. "
                                                 "Analizy odbijają się o limit i kończą błędem."))
    else:
        sprawy.append(("konta-limity", f"Limity wyczerpane na {len(wyczerpane)} z {len(konta)} kont Claude Code engine analiz: "
                                       f"{opis}. Analizy liczą się na pozostałych i trwają dłużej."))


def kontrola_dziennika(sprawy):
    wynik = subprocess.run(["journalctl", "-u", "e-kancelaria", "--since", "-30min", "--no-pager", "-q"],
                           capture_output=True, text=True).stdout
    bledy = sum(wynik.count(w) for w in ("Failed to update prerender cache", "EROFS", "EACCES"))
    if bledy:
        sprawy.append(("dziennik", f"Aplikacja zgłosiła {bledy} błędów zapisu (ISR/uprawnienia) w ostatnich 30 min."))


def profile_kont_cli():
    profile = []
    for plik in (ENV_ANALIZ_CLI, ENV_SCIEZKI_ENGINE):
        try:
            for wiersz in open(plik, encoding="utf-8"):
                if wiersz.startswith("ENGINE_PROFILE="):
                    profile = [p.strip() for p in wiersz.split("=", 1)[1].split(",") if p.strip()]
        except OSError:
            pass
    return profile


def kontrola_gsc(sprawy, teraz=None):
    """Kontrola Search Console: po 10:30 UTC musi istnieć dzisiejszy kontrola-RRRR-MM-DD.json, a jednostka nie może być failed."""
    teraz = teraz or datetime.datetime.now(datetime.UTC)
    if systemctl("is-failed", JEDNOSTKA_GSC) == "failed":
        sprawy.append(("gsc-kontrola", "Kontrola Search Console nie ruszyła: jednostka danaco-e-kancelaria-gsc-check jest w stanie failed "
                                       "(journalctl -u danaco-e-kancelaria-gsc-check); bez niej nie ma też codziennych zgłoszeń do Indexing API."))
        return
    if (teraz.hour, teraz.minute) < GODZINA_KONTROLI_GSC:
        return
    plik = os.path.join(KATALOG_GSC, f"kontrola-{teraz.date().isoformat()}.json")
    if not os.path.exists(plik):
        sprawy.append(("gsc-kontrola", f"Kontrola Search Console nie ruszyła: po {GODZINA_KONTROLI_GSC[0]}:{GODZINA_KONTROLI_GSC[1]} UTC "
                                       f"brak pliku {os.path.basename(plik)} w {KATALOG_GSC}; bez niej nie ma też codziennych "
                                       "zgłoszeń do Indexing API."))


def opis_bledu_konta(stdout, stderr):
    """Czytelny powód nieudanej kontroli konta z wyjścia JSON (`--output-format json`): limit konta albo treść błędu."""
    try:
        dane = json.loads(stdout)
    except (ValueError, TypeError):
        dane = None
    if isinstance(dane, dict):
        wynik = str(dane.get("result") or "").strip()
        if dane.get("is_error") or wynik:
            if "limit" in wynik.lower():
                return f"limit konta ({wynik[:120]})"
            return f"błąd {dane.get('api_error_status') or dane.get('subtype') or 'bez kodu'}: {wynik[:120] or 'bez opisu'}"
    return (stdout + stderr).strip()[:160]


def polecenie_kontroli_kont():
    """Początek wiersza (program i argumenty przed -p), argumenty po -p, zmienne i limit czasu config kontroli kont
    z `danaco-code-cli command`.

    Od 17.10.2026 (danaco-config 3025c07f0, pole miejsca `katalog_startowy: sesje`) program to
    `danaco-code-cli-session-start`, a silnik CLI stoi jako pierwszy argument przed `-p`; pytanie kontrolne idzie po
    `-p` silnika, nie zaraz po programie (inaczej program startu sesji dostaje `-p` jako ścieżkę silnika)."""
    wynik = subprocess.run([CODE_CLI, "command", CONFIG_KONTROLI_KONT], capture_output=True, text=True, timeout=30)
    if wynik.returncode != 0:
        wiersze = [w.strip() for w in wynik.stderr.splitlines() if w.strip()]
        raise RuntimeError((wiersze[-1] if wiersze else f"kod {wynik.returncode}")[:200])
    dane = json.loads(wynik.stdout)
    argumenty = [a for a in dane["argumenty"]]
    przedrostek = []
    if "-p" in argumenty:
        przedrostek, argumenty = argumenty[:argumenty.index("-p")], argumenty[argumenty.index("-p") + 1:]
    zmienne = {k: v for k, v in dane["zmienne"].items() if not v.startswith("<")}
    limit = next((int(w.split("=", 1)[1]) - ZAPAS_JEDNOSTKI_S for w in dane["jednostka"]
                  if w.startswith("RuntimeMaxSec=") and w.split("=", 1)[1].isdigit()), None)
    if not os.path.isabs(dane["program"]) or not limit:
        raise RuntimeError("polecenie config bez bezwzględnej ścieżki programu albo bez limitu czasu")
    if not all(os.path.isabs(a) for a in przedrostek):
        raise RuntimeError("polecenie config ma przed -p argument, który nie jest bezwzględną ścieżką programu")
    return [dane["program"], *przedrostek], argumenty, zmienne, limit


def kontrola_kont_cli(sprawy):
    znacznik = os.path.join(STAN, "konta-cli")
    if os.path.exists(znacznik) and time.time() - os.path.getmtime(znacznik) < ODSTEP_KONT_S:
        try:
            for wiersz in open(znacznik, encoding="utf-8"):
                if wiersz.strip():
                    sprawy.append(("konta-cli", wiersz.strip()))
        except OSError:
            pass
        return
    zle = []
    try:
        poczatek, argumenty, zmienne, limit_s = polecenie_kontroli_kont()
    except (RuntimeError, OSError, ValueError, KeyError, subprocess.SubprocessError) as blad:
        zle = None
        tresc = f"Kontrola kont Claude Code nie ruszyła: konfiguracja Code CLI {CONFIG_KONTROLI_KONT} jest niedostępna ({blad})."
    if zle is not None:
        for profil in profile_kont_cli():
            token = os.path.join(profil, "oauth-token")
            if not os.path.isfile(token):
                zle.append(f"{os.path.basename(profil)}: brak pliku oauth-token")
                continue
            srodowisko = {**zmienne, "PATH": "/usr/local/bin:/usr/bin:/bin", "HOME": os.path.dirname(profil),
                          "CLAUDE_CONFIG_DIR": profil}
            try:
                # Token czyta powłoka konta engine z pliku: w argumentach runuser był widoczny w /proc/<pid>/cmdline.
                proces = subprocess.run(
                    ["runuser", "-u", "danaco-ekancelaria-lexai-pro", "--", "env", "-i",
                     *[f"{k}={v}" for k, v in srodowisko.items()],
                     "sh", "-c", 'CLAUDE_CODE_OAUTH_TOKEN="$(cat "$1")"; export CLAUDE_CODE_OAUTH_TOKEN; shift; exec "$@"',
                     "sh", token, *poczatek, "-p", PYTANIE_KONTROLNE, *argumenty],
                    capture_output=True, text=True, timeout=limit_s, cwd="/danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine")
                if proces.returncode != 0:
                    zle.append(f"{os.path.basename(profil)}: {opis_bledu_konta(proces.stdout, proces.stderr)}")
            except subprocess.TimeoutExpired:
                zle.append(f"{os.path.basename(profil)}: brak odpowiedzi w {limit_s} s")
        tresc = ("Konta Claude Code engine analiz nie działają — " + "; ".join(zle) + ".") if zle else ""
    with open(znacznik, "w", encoding="utf-8") as f:
        f.write(tresc + "\n" if tresc else "")
    if tresc:
        sprawy.append(("konta-cli", tresc))


def sekret_engine():
    for wiersz in open(ENV_ANALIZ_CLI, encoding="utf-8"):
        if wiersz.startswith("ENGINE_SECRET="):
            return wiersz.split("=", 1)[1].strip().strip('"')
    return ""


def bieg_engine():
    """Próbny bieg /asystent pod blokadą (tryb pełny i szybki nie biegną naraz); wynik w znaczniku `bieg-engine`.

    Zwraca opis awarii albo pusty tekst, gdy bieg się udał."""
    with open(os.path.join(STAN, "bieg.blokada"), "w", encoding="utf-8") as blokada:
        fcntl.flock(blokada, fcntl.LOCK_EX)
        kod, odp = pobierz(ASYSTENT_ENGINE, {"pytanie": "Czym zajmuje się e-kancelaria.app? Jedno zdanie."}, limit=120,
                           naglowki={"X-Engine-Secret": sekret_engine()})
        try:
            dane = json.loads(odp) if odp else {}
        except json.JSONDecodeError:
            dane = {}
        tresc = "" if kod == 200 and dane.get("ok") else (
            f"Engine analiz nie wykonuje biegu Claude Code (czat /asystent: HTTP {kod}, "
            f"{dane.get('kod') or 'brak odpowiedzi'} {str(dane.get('opis') or odp or '')[:160]}) — analizy i czat klientów nie działają.")
        zapisz_znacznik_biegu(tresc)
    return tresc


def zapisz_znacznik_biegu(tresc):
    with open(os.path.join(STAN, "bieg-engine"), "w", encoding="utf-8") as f:
        f.write(tresc + "\n" if tresc else "")


def kontrola_biegu_engine(sprawy):
    znacznik = os.path.join(STAN, "bieg-engine")
    if os.path.exists(znacznik) and time.time() - os.path.getmtime(znacznik) < ODSTEP_BIEGU_S:
        with open(znacznik, encoding="utf-8") as f:
            tresc = f.read().strip()
    else:
        tresc = bieg_engine()
    if tresc:
        sprawy.append(("bieg-engine", tresc))


def kontrola_zasobow(sprawy):
    for domena in DOMENY_CERT:
        wynik = subprocess.run(["bash", "-c", f"echo | openssl s_client -connect {domena}:443 "
                                f"-servername {domena} 2>/dev/null | openssl x509 -noout -enddate"],
                               capture_output=True, text=True, timeout=60).stdout
        if "notAfter=" not in wynik:
            sprawy.append((f"certyfikat-{domena}", f"Nie udało się odczytać certyfikatu {domena}."))
            continue
        koniec = datetime.datetime.strptime(wynik.split("=", 1)[1].strip(), "%b %d %H:%M:%S %Y %Z")
        dni = (koniec - datetime.datetime.now(datetime.UTC).replace(tzinfo=None)).days
        if dni < PROG_CERT_DNI:
            sprawy.append((f"certyfikat-{domena}", f"Certyfikat {domena} wygasa za {dni} dni ({koniec:%Y-%m-%d})."))
    for punkt in ("/", "/danaco-server"):
        d = shutil.disk_usage(punkt)
        proc = int(d.used * 100 / d.total)
        if proc >= PROG_DYSK_PROC:
            sprawy.append((f"dysk{punkt}", f"Dysk {punkt} zajęty w {proc}% (próg {PROG_DYSK_PROC}%)."))


def kontrola_systemu(sprawy):
    """Swap i oczekujący restart po aktualizacji jądra (INFRA-6)."""
    pamiec = {}
    with open("/proc/meminfo", encoding="utf-8") as f:
        for wiersz in f:
            klucz, _, reszta = wiersz.partition(":")
            pamiec[klucz] = int(reszta.split()[0])
    if pamiec.get("SwapTotal"):
        proc = int((pamiec["SwapTotal"] - pamiec.get("SwapFree", 0)) * 100 / pamiec["SwapTotal"])
        if proc >= PROG_SWAP_PROC:
            sprawy.append(("swap", f"Swap zajęty w {proc}% (próg {PROG_SWAP_PROC}%)."))
    znacznik = "/var/run/reboot-required"
    if os.path.exists(znacznik):
        dni = (time.time() - os.path.getmtime(znacznik)) / 86400
        if dni >= PROG_RESTART_DNI:
            sprawy.append(("restart-jadra", f"Serwer czeka na restart po aktualizacji od {int(dni)} dni "
                                            "(/var/run/reboot-required); restart przy w_toku 0 engine."))


def sekret_workera():
    with open(ENV_WITRYNY, encoding="utf-8") as f:
        for wiersz in f:
            if wiersz.startswith("WORKER_SECRET="):
                return wiersz.split("=", 1)[1].strip().strip('"').strip("'")
    return ""


def pobierz_worker(sciezka):
    kod, tresc = pobierz(f"{WORKER}{sciezka}", naglowki={"X-Worker-Secret": sekret_workera()})
    if kod != 200:
        raise RuntimeError(f"Worker {sciezka.split('?')[0]} → HTTP {kod or 'brak odpowiedzi'}")
    return json.loads(tresc)


def kontrola_spraw(sprawy, teraz_ms=None):
    """Sprawy klientów w D1: zawieszone w analizie, opłacone bez startu, zakończone błędem."""
    teraz_ms = teraz_ms or int(time.time() * 1000)
    analyzing = pobierz_worker("/internal/sprawy?status=analyzing&limit=200")["sprawy"]
    wiszace = [c for c in analyzing if teraz_ms - c["zmieniona"] > PROG_ANALYZING_MIN * 60_000]
    if wiszace:
        sprawy.append(("sprawy-analyzing", f"{len(wiszace)} spraw(y) w analizie dłużej niż {PROG_ANALYZING_MIN} min "
                                           f"bez wyniku: " + ", ".join(c["id"][:8] for c in wiszace[:10]) + "."))
    paid = pobierz_worker("/internal/sprawy?status=paid&limit=200")["sprawy"]
    bez_startu = [c for c in paid if teraz_ms - c["zmieniona"] > PROG_PAID_MIN * 60_000]
    if bez_startu:
        sprawy.append(("sprawy-paid", f"{len(bez_startu)} opłacon(e) spraw(y) bez startu analizy ponad "
                                      f"{PROG_PAID_MIN} min: " + ", ".join(c["id"][:8] for c in bez_startu[:10]) + "."))
    bledy = pobierz_worker("/internal/sprawy?status=error&limit=200")["sprawy"]
    nowe = [c for c in bledy if teraz_ms - c["zmieniona"] < OKNO_BLEDOW_S * 1000]
    if nowe:
        sprawy.append(("sprawy-error", f"{len(nowe)} spraw(y) zakończon(e) błędem w ostatniej dobie "
                                       f"(klient czeka na zwrot): " + ", ".join(c["id"][:8] for c in nowe[:10]) + "."))


def kontrola_dziennika_workera(sprawy, teraz_ms=None):
    """Dziennik zdarzeń Workera (/internal/dziennik): błędy serwera w ostatniej godzinie. 404 = Worker bez dziennika."""
    teraz_ms = teraz_ms or int(time.time() * 1000)
    od = teraz_ms - OKNO_BLEDOW_WORKERA_S * 1000
    kod, tresc = pobierz(f"{WORKER}/internal/dziennik?podsumowanie=1&poziom=error&od={od}",
                         naglowki={"X-Worker-Secret": sekret_workera()})
    if kod == 404:
        return
    if kod != 200:
        raise RuntimeError(f"Worker /internal/dziennik → HTTP {kod or 'brak odpowiedzi'}")
    bledy = [w for w in json.loads(tresc)["podsumowanie"] if w["zdarzenie"] in ("blad.http", "blad.wyjatek")]
    razem = sum(w["n"] for w in bledy)
    if razem >= PROG_BLEDOW_WORKERA:
        opis = ", ".join(f"{w['zdarzenie']} {w['kod'] or '?'} ×{w['n']}" for w in bledy[:5])
        sprawy.append(("worker-bledy", f"Worker zwrócił {razem} błąd(ów) serwera w ostatniej godzinie ({opis}); "
                                       "szczegóły: GET /internal/dziennik?poziom=error albo Workers Logs."))


def kontrola_poczty(sprawy, teraz_ms=None):
    """Poczta do klientów (Resend przez Worker) i oddzwonienia proxy w ostatniej dobie."""
    teraz_ms = teraz_ms or int(time.time() * 1000)
    poczta = pobierz_worker("/internal/statystyki").get("poczta") or {}
    nieudane = [p for p in poczta.get("ostatnieNieudane") or [] if teraz_ms - p.get("kiedy", 0) < OKNO_BLEDOW_S * 1000]
    if nieudane:
        opis = "; ".join(f"{p['rodzaj']} → {p['adres']}: {p['blad'][:80]}" for p in nieudane[:5])
        sprawy.append(("poczta-klientow", f"{len(nieudane)} nieudan(e) wysyłk(i) poczty do klientów w ostatniej dobie: {opis}."))
    prog = datetime.datetime.now(datetime.UTC) - datetime.timedelta(seconds=OKNO_BLEDOW_S)
    zle = {"oddzwonienie": 0, "poczta": 0}
    try:
        with open(DZIENNIK_PROXY, encoding="utf-8", errors="replace") as f:
            for wiersz in f:
                try:
                    kiedy = datetime.datetime.strptime(wiersz[:20], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=datetime.UTC)
                except ValueError:
                    continue
                if kiedy < prog:
                    continue
                if "oddzwonienie nieudane" in wiersz or "oddzwonienie odrzucone" in wiersz:
                    zle["oddzwonienie"] += 1
                elif "/poczta kod=" in wiersz and "/poczta kod=200" not in wiersz:
                    zle["poczta"] += 1
    except OSError:
        return
    if zle["oddzwonienie"]:
        sprawy.append(("oddzwonienia", f"Proxy nie dostarczył wyniku do Workera {zle['oddzwonienie']} raz(y) w ostatniej "
                                       f"dobie ({DZIENNIK_PROXY})."))
    if zle["poczta"]:
        sprawy.append(("poczta-formularzy", f"Wysyłka formularzy przez engine (/poczta) nieudana {zle['poczta']} "
                                            f"raz(y) w ostatniej dobie."))


# --- tryb szybki: alarmy krytyczne przez danaco-diagnostic -------------------------------------------------------

PLIK_DIAGNOSTYKI = "/danaco-server/danaco-services/danaco-diagnostic/data/kontrole/e-kancelaria.json"
# Źródło musi być równe nazwie pliku bez .json (tak sprawdza danaco-diagnostic).
ZRODLO_DIAGNOSTYKI, NAZWA_APLIKACJI = "e-kancelaria", "e-kancelaria.app"
STAN_SZYBKI = "szybka.json"
# Wynik starszy niż 5 min (pięć przebiegów timera) danaco-diagnostic uznaje za brak monitor: osobny alarm krytyczny.
WAZNOSC_WYNIKU_S = 300
# Awaria dopiero po dwóch kolejnych nieudanych przebiegach (każdy z powtórką po 3 s), czyli po 1–2 minutach.
PROG_POTWIERDZEN = 2
# Kolejka stoi, gdy analizy czekają, a żadna nie jest w toku, przez 5 kolejnych przebiegów (5 min).
PROGI_POTWIERDZEN = {"kolejka": 5}
# Ważność ostatniego pomiaru kontroli (audyt 08.10.2026, OPS-07): kontrola, która tyle czasu nie dała wyniku
# (np. /internal/sprawy odpowiada 401 albo 500 przy zielonym /health), jest zgłaszana jako utrata obserwacji,
# zamiast powtarzać stare „ok”. Próbny bieg idzie co ODSTEP_BIEGU_S, więc ma dłuższą ważność.
WAZNOSC_POMIARU_S = 15 * 60
WAZNOSC_POMIARU = {"bieg": 3 * ODSTEP_BIEGU_S}
# Kontrole liczone ze stanu engine: przy leżącym engine zgłasza go jego własna kontrola.
ZALEZNE_OD_ENGINE = {"plugin", "kolejka", "bledy-biegow", "konta", "bieg"}
# Kontrole liczone ze stanu LexAreny: przy leżącej LexArenie zgłasza ją jej własny wiersz ("lexarena"), a nie utrata obserwacji.
# Sama "lexarena" NIE jest zależna od engine analiz: LexArena to osobna usługa i jej awaria ma być widoczna zawsze.
ZALEZNE_OD_LEXARENY = {"konta-lexarena", "config-lexarena"}
# Same nieudane biegi: w ostatniej godzinie co najmniej tyle biegów engine i żaden udany.
PROG_BIEGOW_BEZ_SUKCESU = 3
ODSTEP_POWTORKI_S = 3
USLUGI_LOKALNE = (
    ("proxy", "Proxy analiz", "http://127.0.0.1:3100/stan", "danaco-e-kancelaria-analysis-proxy"),
    ("przepisy-proxy", "Proxy przepisów (baza LEX)", "http://127.0.0.1:3200/stan", "danaco-e-kancelaria-przepisy-proxy"),
    ("instytucje-proxy", "Proxy instytucji", "http://127.0.0.1:3400/stan", "danaco-e-kancelaria-instytucje-proxy"),
    ("generator-pdf", "Generator PDF", STAN_GENERATORA, "danaco-e-kancelaria-pdf-generator"),
    ("engine", "Usługa analiz", STAN_ENGINE, "danaco-e-kancelaria-analysis-service"),
    ("lexarena", "Usługa LexArena", STAN_LEXARENY, "danaco-e-kancelaria-lexarena"),
)


def iso(znacznik):
    return datetime.datetime.fromtimestamp(znacznik, datetime.UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def stan_uslugi(adres):
    """(stan JSON albo None, opis błędu): /stan musi odpowiedzieć 200 z "ok": true; jedna powtórka (restart usługi trwa chwilę)."""
    for proba in range(2):
        kod, tresc = pobierz(adres, limit=10)
        try:
            dane = json.loads(tresc) if kod == 200 else None
        except ValueError:
            dane = None
        if isinstance(dane, dict) and dane.get("ok"):
            return dane, ""
        if proba == 0:
            time.sleep(ODSTEP_POWTORKI_S)
    return None, f"HTTP {kod or 'brak odpowiedzi'}"


def _okna(stan_engine, okno):
    """Suma liczników okna (`1h`, `24h`, `7d`) wszystkich kont engine."""
    suma = {}
    for profil in stan_engine.get("profile") or []:
        for nazwa, wartosc in (((profil.get("zuzycie") or {}).get("okna") or {}).get(okno) or {}).items():
            if isinstance(wartosc, int):
                suma[nazwa] = suma.get(nazwa, 0) + wartosc
    return suma


def kontrola_kolejki(stan_engine):
    kolejka = stan_engine.get("kolejka") or {}
    czeka = int(kolejka.get("czeka", 0)) + int(kolejka.get("czeka_priorytet", 0))
    w_toku = int(kolejka.get("w_toku", 0)) + int(kolejka.get("w_toku_priorytet", 0))
    if czeka and not w_toku:
        return (f"Kolejka silnika stoi: czeka {czeka} analiz, a żadna nie jest w toku.",
                "Sprawdź usługę analiz (journalctl -u danaco-e-kancelaria-analysis-service -n 100) i limity kont w GET 127.0.0.1:8792/stan.")
    return None


def kontrola_bledow_biegow(stan_engine):
    okno = _okna(stan_engine, "1h")
    biegi = okno.get("biegi", 0)
    if biegi >= PROG_BIEGOW_BEZ_SUKCESU and not okno.get("ok", 0):
        return (f"Engine w ostatniej godzinie wykonał {biegi} biegów i żaden się nie udał (błędy {okno.get('bledy', 0)}, "
                f"limity {okno.get('limity', 0)}, odmowy kont {okno.get('odmowy_konta', 0)}, przerwane {okno.get('przerwane', 0)}) "
                "— analizy klientów się nie wykonują.",
                "Sprawdź dziennik usługi analiz (journalctl -u danaco-e-kancelaria-analysis-service -n 200) i konta Claude Code w GET 127.0.0.1:8792/stan.")
    return None


def kontrola_kont_engine(stan_engine):
    konta = stan_engine.get("profile") or []
    if konta and all(k.get("cooldown_s", 0) > 0 for k in konta):
        najkrocej = min(k["cooldown_s"] for k in konta)
        return (f"Wszystkie {len(konta)} konta Claude Code engine (z rezerwą) są na cooldown; najbliższe wraca za "
                f"{czas_pl(najkrocej)} — analizy się nie wykonują.",
                "Limity kont: GET 127.0.0.1:8792/stan (pole profile); dodatkowe konto dopisuje się w ENGINE_PROFILE.")
    return None


def kontrola_kont_lexareny(stan_lexareny):
    """Wszystkie konta modelu LexAreny na cooldown: aren (analiza argumentów, ocena, skrypt) nie da się policzyć."""
    konta = stan_lexareny.get("profile") or []
    if konta and all(k.get("cooldown_s", 0) > 0 for k in konta):
        najkrocej = min(k["cooldown_s"] for k in konta)
        return (f"Wszystkie {len(konta)} konta Claude Code engine LexArena są na cooldown; najbliższe wraca za "
                f"{czas_pl(najkrocej)} — areny nie liczą rund, oceny ani skryptów.",
                "Limity kont: GET 127.0.0.1:8798/stan (pole profile); konta są wspólne z engine analiz (LEXARENA_ENGINE_PROFILE).")
    return None


def kontrola_config_lexareny(stan_lexareny):
    """Config Code CLI LexAreny (program, model, sandbox) musi być sprawne; kontrola bez próbnego biegu modelu."""
    config = stan_lexareny.get("config")
    if isinstance(config, dict) and config.get("ok") is False:
        return ("Engine LexArena zgłasza niesprawne config Code CLI (config.ok = false) — areny nie mogą uruchomić modelu.",
                "Sprawdź GET 127.0.0.1:8798/stan (pole config) i journalctl -u danaco-e-kancelaria-lexarena -n 100.")
    return None


def kontrola_plugin_szybka(stan_engine):
    if not stan_engine.get("plugin"):
        return ("Usługa analiz nie widzi pluginu Danaco Core CRS — analizy są odrzucane.",
                "Sprawdź ścieżkę pluginu w /etc/danaco/secrets/e-kancelaria-app/ekancelaria-analysis-service.env i wydanie Danaco Core LexAI Pro.")
    return None


def kontrola_biegu_szybka(stan_engine, pamiec, teraz):
    """Próbny bieg, gdy przypada (None = w tym przebiegu nierozstrzygnięte). Udany bieg klienta od ostatniego razu
    (wzrost licznika udanych biegów z 7 dni) zastępuje próbny, nie zużywa limitu i sam jest pomiarem: werdykt „działa”.
    Dawniej dawał „nierozstrzygnięte”, więc po awarii alarm trzymał stary werdykt, a każdy kolejny udany bieg klienta
    odsuwał własną sondę o ODSTEP_BIEGU_S (19.10.2026: alarm „bieg” świecił po naprawie silnika mimo udanych biegów)."""
    udane = _okna(stan_engine, "7d").get("ok", 0)
    if udane > pamiec.get("udane_biegi", udane):
        pamiec.update(ostatni_bieg=teraz, bieg_blad="", bieg_bledy=0, udane_biegi=udane)
        if not TEST_RUN:
            zapisz_znacznik_biegu("")
        return False
    pamiec["udane_biegi"] = udane
    odstep = ODSTEP_BIEGU_S
    if pamiec.get("bieg_blad"):
        odstep = 0 if pamiec.get("bieg_bledy", 0) < PROG_POTWIERDZEN else ODSTEP_BIEGU_PO_BLEDZIE_S
    if TEST_RUN or teraz - pamiec.get("ostatni_bieg", 0) < odstep:
        return None
    tresc = bieg_engine()
    pamiec.update(ostatni_bieg=teraz, bieg_blad=tresc, bieg_bledy=pamiec.get("bieg_bledy", 0) + 1 if tresc else 0)
    return (tresc, "Bieg /asystent: journalctl -u danaco-e-kancelaria-analysis-service -n 100 (sandbox bwrap, konta, model).") if tresc else False


def kontrola_spraw_szybka():
    teraz_ms = int(time.time() * 1000)
    wiszace = [c for c in pobierz_worker("/internal/sprawy?status=analyzing&limit=200")["sprawy"]
               if teraz_ms - c["zmieniona"] > PROG_ANALYZING_MIN * 60_000]
    bez_startu = [c for c in pobierz_worker("/internal/sprawy?status=paid&limit=200")["sprawy"]
                  if teraz_ms - c["zmieniona"] > PROG_PAID_MIN * 60_000]
    if not wiszace and not bez_startu:
        return None
    opis = []
    if bez_startu:
        opis.append(f"{len(bez_startu)} opłacon(e) bez startu ponad {PROG_PAID_MIN} min")
    if wiszace:
        opis.append(f"{len(wiszace)} w analizie dłużej niż {PROG_ANALYZING_MIN} min")
    return ("Sprawy klientów nie są analizowane: " + "; ".join(opis) + " (" +
            ", ".join(c["id"][:8] for c in (bez_startu + wiszace)[:6]) + ").",
            "Lista: GET api.e-kancelaria.app/internal/sprawy?status=paid|analyzing; monitor Workera ponawia bieg po 35 min.")


def kontrole_szybkie(pamiec, teraz):
    """Surowe wyniki przebiegu: klucz → (nazwa, None gdy działa, albo (tekst, rada)). Brak klucza = nierozstrzygnięte."""
    wyniki = {}
    stan_engine = stan_lexareny = None
    for klucz, nazwa, adres, usluga in USLUGI_LOKALNE:
        dane, blad = stan_uslugi(adres)
        if klucz == "engine":
            stan_engine = dane
        elif klucz == "lexarena":
            stan_lexareny = dane
        problem = None if dane else (f"{nazwa} nie odpowiada poprawnie na /stan ({blad}).",
                                     f"Sprawdź usługę {usluga}: systemctl status {usluga}; journalctl -u {usluga} -n 50.")
        if klucz == "generator-pdf" and dane and not dane.get("sekret_ustawiony"):
            problem = ("Generator PDF działa bez sekretu — odrzuca każde zlecenie składu raportu i pisma.",
                       "Sprawdź plik środowiska usługi danaco-e-kancelaria-pdf-generator.")
        wyniki[klucz] = (nazwa, problem)
    if stan_engine is not None:
        for klucz, nazwa, kontrola in (("plugin", "Plugin engine", kontrola_plugin_szybka),
                                       ("kolejka", "Kolejka engine", kontrola_kolejki),
                                       ("bledy-biegow", "Biegi engine", kontrola_bledow_biegow),
                                       ("konta", "Konta Claude Code engine", kontrola_kont_engine)):
            wyniki[klucz] = (nazwa, kontrola(stan_engine))
        bieg = kontrola_biegu_szybka(stan_engine, pamiec, teraz)
        if bieg is not None:
            wyniki["bieg"] = ("Próbny bieg /asystent", bieg or None)
    if stan_lexareny is not None:
        for klucz, nazwa, kontrola in (("konta-lexarena", "Konta Claude Code engine LexArena", kontrola_kont_lexareny),
                                       ("config-lexarena", "Config Code CLI engine LexArena", kontrola_config_lexareny)):
            wyniki[klucz] = (nazwa, kontrola(stan_lexareny))
    try:
        wyniki["sprawy"] = ("Sprawy klientów", kontrola_spraw_szybka())
    except Exception as blad:  # noqa: BLE001 — Worker nieosiągalny: sprawdza go danaco-diagnostic (api.e-kancelaria.app/health)
        print(f"sprawy: nierozstrzygnięte ({blad})")
    return wyniki


def potwierdz(wyniki, pamiec, teraz):
    """Kontrole dla danaco-diagnostic: `blad` po wymaganej liczbie kolejnych nieudanych przebiegów, poza tym `ok`.
    Kontrola nierozstrzygnięta w tym przebiegu zachowuje poprzedni werdykt, ale najwyżej przez WAZNOSC_POMIARU_S
    od ostatniego pomiaru: potem jest zgłaszana jako utrata obserwacji (OPS-07)."""
    liczniki = pamiec.setdefault("liczniki", {})
    for klucz, (nazwa, problem) in wyniki.items():
        if problem is None:
            liczniki[klucz] = {"nazwa": nazwa, "bledy": 0, "zmierzono": teraz}
            continue
        poprzedni = liczniki.get(klucz) or {}
        bledy = poprzedni.get("bledy", 0) + 1
        liczniki[klucz] = {"nazwa": nazwa, "bledy": bledy, "od": poprzedni.get("od") if poprzedni.get("bledy") else iso(teraz),
                           "tekst": problem[0], "rada": problem[1], "zmierzono": teraz}
    engine_lezy = (wyniki.get("engine") or (None, None))[1] is not None
    lexarena_lezy = (wyniki.get("lexarena") or (None, None))[1] is not None
    kontrole = []
    for klucz, l in sorted(liczniki.items()):
        zmierzono = l.get("zmierzono", teraz)
        if (klucz not in wyniki and not (engine_lezy and klucz in ZALEZNE_OD_ENGINE)
                and not (lexarena_lezy and klucz in ZALEZNE_OD_LEXARENY)
                and teraz - zmierzono > WAZNOSC_POMIARU.get(klucz, WAZNOSC_POMIARU_S)):
            kontrole.append({"klucz": klucz, "nazwa": l["nazwa"], "stan": "blad", "od": iso(zmierzono),
                             "tekst": f"Kontrola „{l['nazwa']}” nie daje wyniku od {iso(zmierzono)} — stan nieznany.",
                             "rada": "Sprawdź dziennik monitora (journalctl -u danaco-e-kancelaria-monitor-fast) i trasę, z której kontrola czyta."})
            continue
        if l["bledy"] >= PROGI_POTWIERDZEN.get(klucz, PROG_POTWIERDZEN):
            kontrole.append({"klucz": klucz, "nazwa": l["nazwa"], "stan": "blad", "tekst": l["tekst"], "rada": l["rada"], "od": l["od"]})
        else:
            kontrole.append({"klucz": klucz, "nazwa": l["nazwa"], "stan": "ok"})
    return kontrole


def zapisz_wynik_diagnostyki(kontrole, teraz):
    """Atomowy zapis pliku wyniku dla danaco-diagnostic (root, 0644); bez katalogu diagnostyki nic nie zapisuje."""
    katalog = os.path.dirname(PLIK_DIAGNOSTYKI)
    if not os.path.isdir(katalog):
        print(f"brak katalogu {katalog} (danaco-diagnostic bez punktu kontroli) — wynik nie zapisany")
        return False
    dane = {"wersja": 1, "zrodlo": ZRODLO_DIAGNOSTYKI, "nazwa": NAZWA_APLIKACJI, "zmierzono": iso(teraz),
            "waznosc_s": WAZNOSC_WYNIKU_S, "kontrole": kontrole}
    tymczasowy = PLIK_DIAGNOSTYKI + ".nowy"
    deskryptor = os.open(tymczasowy, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o644)
    os.fchmod(deskryptor, 0o644)
    with os.fdopen(deskryptor, "w", encoding="utf-8") as f:
        json.dump(dane, f, ensure_ascii=False)
    os.replace(tymczasowy, PLIK_DIAGNOSTYKI)
    return True


def main_szybka():
    teraz = time.time()
    plik = os.path.join(STAN, STAN_SZYBKI)
    try:
        with open(plik, encoding="utf-8") as f:
            pamiec = json.load(f)
    except (OSError, ValueError):
        pamiec = {}
    kontrole = potwierdz(kontrole_szybkie(pamiec, teraz), pamiec, teraz)
    for k in kontrole:
        if k["stan"] == "blad":
            print(f"BŁĄD {k['klucz']}: {k['tekst']}")
    if TEST_RUN:
        print(f"test-run szybka: kontroli={len(kontrole)}, błędów={sum(k['stan'] == 'blad' for k in kontrole)} (bez zapisu)")
        return 0
    zapisz_wynik_diagnostyki(kontrole, teraz)
    with open(plik + ".nowy", "w", encoding="utf-8") as f:
        json.dump(pamiec, f)
    os.replace(plik + ".nowy", plik)
    return 0


def wyslij(tresci):
    m = EmailMessage()
    m["From"] = NADAWCA
    m["To"] = ODBIORCA
    m["Subject"] = f"[ALARM] e-kancelaria.app — {len(tresci)} problem(y)"
    m.set_content("Monitor e-kancelaria.app wykrył problemy:\n\n" + "\n".join(f"- {t}" for t in tresci) +
                  "\n\nDzienniki: journalctl -u e-kancelaria / danaco-e-kancelaria-analysis-service / danaco-lex-api\n"
                  "Monitor: /usr/local/sbin/danaco-e-kancelaria-monitor.py (timer danaco-e-kancelaria-monitor.timer)\n")
    s = smtplib.SMTP("127.0.0.1", 587, timeout=30)
    s.starttls(context=ssl._create_unverified_context())
    s.login(NADAWCA, open(HASLO_NADAWCY, encoding="utf-8").read().strip())
    s.send_message(m)
    s.quit()


def main(argv=None):
    # --test-run: wszystkie kontrole bez wysyłki poczty i bez znaczników ciszy (sprawdzenie po zmianie).
    # --szybka: tryb szybki dla danaco-diagnostic (razem z --test-run: bez zapisu wyniku i stanu).
    global TEST_RUN
    argumenty = argv if argv is not None else __import__("sys").argv[1:]
    test_run = TEST_RUN = "--test-run" in argumenty
    os.makedirs(STAN, exist_ok=True)
    if "--szybka" in argumenty:
        return main_szybka()
    sprawy = []
    kontrole = [kontrola_http, kontrola_wyszukiwarki, kontrola_uslug, kontrola_plugin, kontrola_generatora,
                kontrola_limitow_kont, kontrola_dziennika, kontrola_gsc, kontrola_kont_cli, kontrola_biegu_engine, kontrola_zasobow, kontrola_systemu,
                kontrola_spraw, kontrola_dziennika_workera, kontrola_poczty]
    if test_run:
        kontrole.remove(kontrola_kont_cli)
        kontrole.remove(kontrola_biegu_engine)
    for kontrola in kontrole:
        try:
            kontrola(sprawy)
        except Exception as blad:  # noqa: BLE001 — awaria jednej kontroli nie wstrzymuje pozostałych
            sprawy.append((f"kontrola-{kontrola.__name__}", f"Kontrola {kontrola.__name__} nie wykonała się: {blad}"))
    for _, tresc in sprawy:
        print(tresc)
    if test_run:
        print(f"test-run: uwag={len(sprawy)} (bez poczty)")
        return 0
    with open(os.path.join(STAN, "ostatni-bieg"), "w") as f:
        f.write(datetime.datetime.now(datetime.UTC).strftime("%Y-%m-%dT%H:%M:%SZ") + f" uwag={len(sprawy)}\n")
    nowe = [(k, t) for k, t in sprawy
            if not (os.path.exists(z := os.path.join(STAN, "cisza-" + k.replace("/", "_")))
                    and time.time() - os.path.getmtime(z) < CISZA_S)]
    if not nowe:
        return 0
    wyslij([t for _, t in nowe])
    for k, _ in nowe:
        open(os.path.join(STAN, "cisza-" + k.replace("/", "_")), "w").close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
