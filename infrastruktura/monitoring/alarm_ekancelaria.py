#!/usr/bin/env python3
"""Strażnik stanu e-kancelaria.app na danaco-server (od 07.10.2026, po przeprowadzce).

Cichy, dopóki nie wykryje problemu. Alarm idzie pocztą przez lokalny serwer
Stalwart, tym samym kanałem co strażnik poczty. Ten sam alarm najwyżej raz na 6 h.
Uruchamia timer ekancelaria-alarm.timer co 15 minut, jako root.
"""

import datetime
import json
import os
import shutil
import smtplib
import ssl
import subprocess
import time
import urllib.request
from email.message import EmailMessage

STAN = "/var/lib/ekancelaria-alarm"
NADAWCA = "noreply@danaco-group.pl"
ODBIORCA = "dnaharnowicz@danaco-group.pl"
HASLO_NADAWCY = "/etc/danaco/danaco-hotmail/noreply.haslo"
CISZA_S = 6 * 3600
PROG_CERT_DNI = 21
PROG_DYSK_PROC = 90
PROG_DESKRYPTORY = 900
# Kontrola kont CLI kosztuje wywołanie modelu, więc najwyżej raz na 6 h.
ODSTEP_KONT_S = 6 * 3600
# Pełny bieg czatu przez usługę silnika (piaskownica bwrap, konto, model) co godzinę: 07.10.2026 bieg padał
# przez 24 min (22:29–22:53 UTC, „bwrap: execvp claude”), a /stan i kontrola kont poza piaskownicą tego nie widziały.
ODSTEP_BIEGU_S = 3600
ASYSTENT_SILNIKA = "http://127.0.0.1:8792/asystent"
ENV_ANALIZ_CLI = "/etc/danaco/ekancelaria-silnik.env"
STAN_SILNIKA = "http://127.0.0.1:8792/stan"
STAN_GENERATORA = "http://127.0.0.1:3500/stan"
# Generator PDF liczy tylko własne błędy składu (500); już jeden oznacza dokument, którego klient nie dostał.
PROG_BLEDOW_GENERATORA = 1
# Dziennik zdarzeń Workera: błędy serwera (5xx i wyjątki) w ostatniej godzinie.
PROG_BLEDOW_WORKERA = 5
OKNO_BLEDOW_WORKERA_S = 3600
ENV_WITRYNY = "/etc/danaco/ekancelaria.env"
WORKER = "https://api.e-kancelaria.app"
DZIENNIK_MOSTU = "/danaco-services/logs/e-kancelaria-app/production/mosty/ekancelaria-most.log"
# Sprawy: strażnik Workera ponawia bieg po 35 min, więc 40 min w analyzing to już zawieszenie.
PROG_ANALYZING_MIN = 40
# Opłacona sprawa rusza w ciągu sekund; 15 min w "paid" znaczy, że zlecenie nie wyszło.
PROG_PAID_MIN = 15
OKNO_BLEDOW_S = 24 * 3600
PROG_SWAP_PROC = 90
PROG_RESTART_DNI = 3
# Bieg --proba niczego nie zapisuje: ani znaczników ciszy, ani stanu restartów, ani kontroli kont CLI.
PROBA = False

ADRESY = {
    "strona główna": "https://e-kancelaria.app/",
    "api zdrowia": "https://e-kancelaria.app/api/health",
    "ikona iOS": "https://e-kancelaria.app/apple-icon",
    "Worker": "https://api.e-kancelaria.app/health",
    "most silnika (brama)": "https://e-kancelaria.app/silnik/stan",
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
    "e-kancelaria", "ekancelaria-most", "ekancelaria-most-przepisy", "ekancelaria-most-instytucje",
    "ekancelaria-silnik", "ekancelaria-generator-pdf", "danaco-lex-most-ekancelaria", "danaco-lex-api", "danaco-lex-zapytania",
    "danaco-lex-repo", "danaco-caddy", "danaco-postgresql-18",
]
# Zapytanie wzorcowe: od 15.09 do 07.10.2026 wyszukiwarka zwracała tu losowe przepisy.
WZORZEC_SZUKANIA = ("zasiedzenie nieruchomości", "KC", "art. 172")


def pobierz(adres, cialo=None, limit=25, naglowki=None):
    dane = json.dumps(cialo).encode() if cialo is not None else None
    zad = urllib.request.Request(adres, data=dane, headers={"Content-Type": "application/json",
                                                            "User-Agent": "ekancelaria-alarm", **(naglowki or {})})
    try:
        with urllib.request.urlopen(zad, timeout=limit) as odp:
            return odp.status, odp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as blad:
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
    martwe = [u for u in USLUGI if systemctl("is-active", u) != "active"]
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
            teraz[u] = int(systemctl("show", u, "-p", "NRestarts", "--value") or 0)
        except ValueError:
            continue
        if u in poprzednio and teraz[u] > poprzednio[u]:
            wzrosty.append(f"{u} +{teraz[u] - poprzednio[u]}")
    if not PROBA:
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


def kontrola_wtyczki(sprawy):
    kod, tresc = pobierz("http://127.0.0.1:8792/stan")
    try:
        stan = json.loads(tresc)
    except ValueError:
        stan = {}
    wtyczka = stan.get("wtyczka")
    kolejka = (stan.get("licznik") or {}).get("w_kolejce", 0)
    if kolejka >= 4:
        sprawy.append(("kolejka", f"W kolejce silnika czeka {kolejka} analiz — klienci czekają ponad obiecany czas."))
    if not wtyczka:
        sprawy.append(("wtyczka", f"Silnik analiz nie widzi wtyczki Danaco Core CRS (HTTP {kod}) — analizy są odrzucane."))
    try:
        serwery = json.load(open("/etc/danaco/mcp-lex-ekancelaria.json")).get("mcpServers", {})
    except (OSError, ValueError):
        serwery = {}
    # Od wtyczki 0.6.6 (07.10.2026) jedynym serwerem MCP analiz jest pełna baza LEX; danaco-core usunięty celowo.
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
                                                  "(dziennik: /danaco-services/logs/e-kancelaria-app/production/generator-pdf/)."))
    if not PROBA:
        with open(plik, "w", encoding="utf-8") as f:
            json.dump({"bledy": bledy, "czas_pracy_s": czas_pracy}, f)


def kontrola_limitow_kont(sprawy):
    """Limity kont Claude Code silnika: alarm, gdy większość kont głównych jest na karencji (limit albo odmowa konta)."""
    _, tresc = pobierz(STAN_SILNIKA, limit=10)
    try:
        konta = [k for k in json.loads(tresc)["profile"] if not k.get("rezerwa")]
    except (ValueError, KeyError, TypeError):
        return  # brak odpowiedzi silnika zgłasza kontrola_wtyczki
    wyczerpane = [k for k in konta if k.get("karencja_s", 0) > 0]
    if not konta or len(wyczerpane) * 2 <= len(konta):
        return
    powody = {"limit": "limit użycia", "konto": "odmowa konta"}
    opis = "; ".join(f"{k['konto']} ({powody.get(k.get('powod'), 'karencja')}, jeszcze {czas_pl(k['karencja_s'])})"
                     for k in wyczerpane)
    if len(wyczerpane) == len(konta):
        sprawy.append(("konta-limity-wszystkie", f"Wszystkie {len(konta)} konta Claude Code silnika analiz są wyczerpane: {opis}. "
                                                 "Analizy odbijają się o limit i kończą błędem."))
    else:
        sprawy.append(("konta-limity", f"Limity wyczerpane na {len(wyczerpane)} z {len(konta)} kont Claude Code silnika analiz: "
                                       f"{opis}. Analizy liczą się na pozostałych i trwają dłużej."))


def kontrola_dziennika(sprawy):
    wynik = subprocess.run(["journalctl", "-u", "e-kancelaria", "--since", "-30min", "--no-pager", "-q"],
                           capture_output=True, text=True).stdout
    bledy = sum(wynik.count(w) for w in ("Failed to update prerender cache", "EROFS", "EACCES"))
    if bledy:
        sprawy.append(("dziennik", f"Aplikacja zgłosiła {bledy} błędów zapisu (ISR/uprawnienia) w ostatnich 30 min."))


def profile_kont_cli():
    for wiersz in open(ENV_ANALIZ_CLI, encoding="utf-8"):
        if wiersz.startswith("SILNIK_PROFILE="):
            return [p.strip() for p in wiersz.split("=", 1)[1].split(",") if p.strip()]
    return []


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
    for profil in profile_kont_cli():
        token = os.path.join(profil, "oauth-token")
        if not os.path.isfile(token):
            zle.append(f"{os.path.basename(profil)}: brak pliku oauth-token")
            continue
        srodowisko = {"PATH": "/usr/local/bin:/usr/bin:/bin", "HOME": os.path.dirname(profil),
                      "CLAUDE_CONFIG_DIR": profil,
                      "CLAUDE_CODE_OAUTH_TOKEN": open(token, encoding="utf-8").read().strip()}
        try:
            proces = subprocess.run(
                ["runuser", "-u", "ekancelaria-silnik", "--", "env", "-i",
                 *[f"{k}={v}" for k, v in srodowisko.items()],
                 "claude", "-p", "Odpowiedz jednym słowem: ok", "--model", "claude-haiku-4-5"],
                capture_output=True, text=True, timeout=120, cwd="/var/lib/ekancelaria-silnik")
            if proces.returncode != 0:
                zle.append(f"{os.path.basename(profil)}: {(proces.stdout + proces.stderr).strip()[:160]}")
        except subprocess.TimeoutExpired:
            zle.append(f"{os.path.basename(profil)}: brak odpowiedzi w 120 s")
    tresc = ("Konta Claude Code silnika analiz nie działają — " + "; ".join(zle) + ".") if zle else ""
    with open(znacznik, "w", encoding="utf-8") as f:
        f.write(tresc + "\n" if tresc else "")
    if tresc:
        sprawy.append(("konta-cli", tresc))


def sekret_silnika():
    for wiersz in open(ENV_ANALIZ_CLI, encoding="utf-8"):
        if wiersz.startswith("SILNIK_SEKRET="):
            return wiersz.split("=", 1)[1].strip().strip('"')
    return ""


def kontrola_biegu_silnika(sprawy):
    znacznik = os.path.join(STAN, "bieg-silnika")
    if os.path.exists(znacznik) and time.time() - os.path.getmtime(znacznik) < ODSTEP_BIEGU_S:
        tresc = open(znacznik, encoding="utf-8").read().strip()
        if tresc:
            sprawy.append(("bieg-silnika", tresc))
        return
    kod, odp = pobierz(ASYSTENT_SILNIKA, {"pytanie": "Czym zajmuje się e-kancelaria.app? Jedno zdanie."}, limit=120,
                       naglowki={"X-Silnik-Sekret": sekret_silnika()})
    try:
        dane = json.loads(odp) if odp else {}
    except json.JSONDecodeError:
        dane = {}
    tresc = "" if kod == 200 and dane.get("ok") else (
        f"Silnik analiz nie wykonuje biegu Claude Code (czat /asystent: HTTP {kod}, "
        f"{dane.get('kod') or 'brak odpowiedzi'} {str(dane.get('opis') or odp or '')[:160]}) — analizy i czat klientów nie działają.")
    with open(znacznik, "w", encoding="utf-8") as f:
        f.write(tresc + "\n" if tresc else "")
    if tresc:
        sprawy.append(("bieg-silnika", tresc))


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
    for punkt in ("/", "/danaco-projects", "/danaco-services"):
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
                                            "(/var/run/reboot-required); restart przy w_toku 0 silnika."))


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
    """Poczta do klientów (Resend przez Worker) i oddzwonienia mostu w ostatniej dobie."""
    teraz_ms = teraz_ms or int(time.time() * 1000)
    poczta = pobierz_worker("/internal/statystyki").get("poczta") or {}
    nieudane = [p for p in poczta.get("ostatnieNieudane") or [] if teraz_ms - p.get("kiedy", 0) < OKNO_BLEDOW_S * 1000]
    if nieudane:
        opis = "; ".join(f"{p['rodzaj']} → {p['adres']}: {p['blad'][:80]}" for p in nieudane[:5])
        sprawy.append(("poczta-klientow", f"{len(nieudane)} nieudan(e) wysyłk(i) poczty do klientów w ostatniej dobie: {opis}."))
    prog = datetime.datetime.now(datetime.UTC) - datetime.timedelta(seconds=OKNO_BLEDOW_S)
    zle = {"oddzwonienie": 0, "poczta": 0}
    try:
        with open(DZIENNIK_MOSTU, encoding="utf-8", errors="replace") as f:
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
        sprawy.append(("oddzwonienia", f"Most nie dostarczył wyniku do Workera {zle['oddzwonienie']} raz(y) w ostatniej "
                                       f"dobie ({DZIENNIK_MOSTU})."))
    if zle["poczta"]:
        sprawy.append(("poczta-formularzy", f"Wysyłka formularzy przez silnik (/poczta) nieudana {zle['poczta']} "
                                            f"raz(y) w ostatniej dobie."))


def wyslij(tresci):
    m = EmailMessage()
    m["From"] = NADAWCA
    m["To"] = ODBIORCA
    m["Subject"] = f"[ALARM] e-kancelaria.app — {len(tresci)} problem(y)"
    m.set_content("Strażnik e-kancelaria.app wykrył problemy:\n\n" + "\n".join(f"- {t}" for t in tresci) +
                  "\n\nDzienniki: journalctl -u e-kancelaria / ekancelaria-silnik / danaco-lex-api\n"
                  "Strażnik: /usr/local/sbin/ekancelaria-alarm.py (timer ekancelaria-alarm.timer)\n")
    s = smtplib.SMTP("127.0.0.1", 587, timeout=30)
    s.starttls(context=ssl._create_unverified_context())
    s.login(NADAWCA, open(HASLO_NADAWCY, encoding="utf-8").read().strip())
    s.send_message(m)
    s.quit()


def main(argv=None):
    # --proba: wszystkie kontrole bez wysyłki poczty i bez znaczników ciszy (sprawdzenie po zmianie).
    global PROBA
    proba = PROBA = "--proba" in (argv if argv is not None else __import__("sys").argv[1:])
    os.makedirs(STAN, exist_ok=True)
    sprawy = []
    kontrole = [kontrola_http, kontrola_wyszukiwarki, kontrola_uslug, kontrola_wtyczki, kontrola_generatora,
                kontrola_limitow_kont, kontrola_dziennika, kontrola_kont_cli, kontrola_biegu_silnika, kontrola_zasobow, kontrola_systemu,
                kontrola_spraw, kontrola_dziennika_workera, kontrola_poczty]
    if proba:
        kontrole.remove(kontrola_kont_cli)
        kontrole.remove(kontrola_biegu_silnika)
    for kontrola in kontrole:
        try:
            kontrola(sprawy)
        except Exception as blad:  # noqa: BLE001 — awaria jednej kontroli nie wstrzymuje pozostałych
            sprawy.append((f"kontrola-{kontrola.__name__}", f"Kontrola {kontrola.__name__} nie wykonała się: {blad}"))
    for _, tresc in sprawy:
        print(tresc)
    if proba:
        print(f"proba: uwag={len(sprawy)} (bez poczty)")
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
