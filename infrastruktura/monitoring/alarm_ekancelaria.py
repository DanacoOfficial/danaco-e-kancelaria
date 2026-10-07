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
ENV_ANALIZ_CLI = "/etc/danaco/ekancelaria-silnik.env"

ADRESY = {
    "strona główna": "https://e-kancelaria.app/",
    "api zdrowia": "https://e-kancelaria.app/api/health",
    "ikona iOS": "https://e-kancelaria.app/apple-icon",
    "Worker": "https://api.e-kancelaria.app/health",
    "most silnika (brama)": "https://e-kancelaria.app/silnik/stan",
}
PRZEPISY = {
    "KC art. 415": "https://e-kancelaria.app/przepisy/kodeks-cywilny/art-415",
    "KRO art. 138": "https://e-kancelaria.app/przepisy/kodeks-rodzinny-i-opiekunczy/art-138",
    "KPC art. 187": "https://e-kancelaria.app/przepisy/kodeks-postepowania-cywilnego/art-187",
}
USLUGI = [
    "e-kancelaria", "ekancelaria-most", "ekancelaria-most-przepisy", "ekancelaria-most-instytucje",
    "ekancelaria-silnik", "danaco-lex-most-ekancelaria", "danaco-lex-api", "danaco-lex-zapytania",
    "danaco-lex-repo", "danaco-caddy", "danaco-postgresql-18",
]
# Zapytanie wzorcowe: od 15.09 do 07.10.2026 wyszukiwarka zwracała tu losowe przepisy.
WZORZEC_SZUKANIA = ("zasiedzenie nieruchomości", "KC", "art. 172")


def pobierz(adres, cialo=None, limit=25):
    dane = json.dumps(cialo).encode() if cialo is not None else None
    zad = urllib.request.Request(adres, data=dane, headers={"Content-Type": "application/json",
                                                            "User-Agent": "ekancelaria-alarm"})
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
    brak = [n for n in ("lex-baza-prawa", "danaco-core") if n not in serwery]
    if brak:
        sprawy.append(("mcp", "W konfiguracji MCP analiz brakuje serwerów: " + ", ".join(brak) + "."))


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


def kontrola_zasobow(sprawy):
    wynik = subprocess.run(["bash", "-c", "echo | openssl s_client -connect e-kancelaria.app:443 "
                            "-servername e-kancelaria.app 2>/dev/null | openssl x509 -noout -enddate"],
                           capture_output=True, text=True).stdout
    if "notAfter=" in wynik:
        koniec = datetime.datetime.strptime(wynik.split("=", 1)[1].strip(), "%b %d %H:%M:%S %Y %Z")
        dni = (koniec - datetime.datetime.now(datetime.UTC).replace(tzinfo=None)).days
        if dni < PROG_CERT_DNI:
            sprawy.append(("certyfikat", f"Certyfikat e-kancelaria.app wygasa za {dni} dni ({koniec:%Y-%m-%d})."))
    for punkt in ("/", "/danaco-projects", "/danaco-services"):
        d = shutil.disk_usage(punkt)
        proc = int(d.used * 100 / d.total)
        if proc >= PROG_DYSK_PROC:
            sprawy.append((f"dysk{punkt}", f"Dysk {punkt} zajęty w {proc}% (próg {PROG_DYSK_PROC}%)."))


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


def main():
    os.makedirs(STAN, exist_ok=True)
    sprawy = []
    for kontrola in (kontrola_http, kontrola_wyszukiwarki, kontrola_uslug, kontrola_wtyczki, kontrola_dziennika,
                     kontrola_kont_cli, kontrola_zasobow):
        try:
            kontrola(sprawy)
        except Exception as blad:  # noqa: BLE001 — awaria jednej kontroli nie wstrzymuje pozostałych
            sprawy.append((f"kontrola-{kontrola.__name__}", f"Kontrola {kontrola.__name__} nie wykonała się: {blad}"))
    with open(os.path.join(STAN, "ostatni-bieg"), "w") as f:
        f.write(datetime.datetime.now(datetime.UTC).strftime("%Y-%m-%dT%H:%M:%SZ") + f" uwag={len(sprawy)}\n")
    for _, tresc in sprawy:
        print(tresc)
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
