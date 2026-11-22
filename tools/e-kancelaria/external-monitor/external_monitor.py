#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Niezależny monitoring e-kancelaria.app z danaco-nexus (od 07.10.2026).

Co 5 minut sprawdza stronę, /api/health, Workera oraz przez tunel SSH generator PDF i engine analiz.
Alarm idzie pocztą z serwera pocztowego nexusa, więc działa także przy martwym danaco-server.
Opcje: --test-run (bez poczty i stanu), --test-mail (wiadomość próbna). Inna opcja kończy się kodem 2.
"""

import contextlib
import json
import os
import smtplib
import socket
import ssl
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from email.message import EmailMessage

STRONA = os.environ.get("MONITOR_ADRES_STRONY", "https://e-kancelaria.app/")
API_ZDROWIA = os.environ.get("MONITOR_ADRES_API", "https://e-kancelaria.app/api/health")
WORKER = os.environ.get("MONITOR_ADRES_WORKERA", "https://api.e-kancelaria.app/health")
STAN_KATALOG = os.environ.get("MONITOR_STAN", "/var/lib/ekancelaria-monitor")
LIMIT_S = int(os.environ.get("MONITOR_LIMIT_S", "20"))
PROG_PORAZEK = max(1, int(os.environ.get("MONITOR_PROG_PORAZEK", "2")))
PRZYPOMNIENIE_S = int(os.environ.get("MONITOR_PRZYPOMNIENIE_S", str(6 * 3600)))

SSH_HOST = os.environ.get("MONITOR_SSH_HOST", "danaco-server")
SSH_UZYTKOWNIK = os.environ.get("MONITOR_SSH_UZYTKOWNIK", "ekancelaria-monitor")
PORT_GENERATORA = int(os.environ.get("MONITOR_PORT_GENERATORA", "3500"))
PORT_ENGINE = int(os.environ.get("MONITOR_PORT_ENGINE", "8792"))

SMTP_HOST = os.environ.get("MONITOR_SMTP_HOST", "mail.danaco-nexus.pl")
SMTP_PORT = int(os.environ.get("MONITOR_SMTP_PORT", "465"))
SMTP_UZYTKOWNIK = os.environ.get("MONITOR_SMTP_UZYTKOWNIK", "noreply@danaco-nexus.pl")
NADAWCA = os.environ.get("MONITOR_NADAWCA", SMTP_UZYTKOWNIK)
ODBIORCA = os.environ.get("MONITOR_ODBIORCA", "dnaharnowicz@danaco-group.pl")

NAZWY = {
    "strona": "strona główna",
    "api-zdrowia": "api zdrowia witryny",
    "worker": "Worker (api.e-kancelaria.app)",
    "tunel-ssh": "tunel SSH do danaco-server",
    "generator-pdf": "generator PDF (danaco-server)",
    "engine": "engine analiz (danaco-server)",
}


def katalog_poswiadczen(nazwa):
    """Ścieżka pliku z poświadczeń systemd (LoadCredential) albo z katalogu konfiguracji."""
    katalog = os.environ.get("CREDENTIALS_DIRECTORY", "")
    return os.path.join(katalog, nazwa) if katalog else os.environ.get("MONITOR_" + nazwa.upper().replace("-", "_") + "_PLIK", "")


def pobierz(adres, limit=LIMIT_S):
    """(kod HTTP albo 0, treść albo opis błędu, czas w sekundach)."""
    start = time.monotonic()
    zadanie = urllib.request.Request(adres, headers={"User-Agent": "ekancelaria-external-monitor"})
    try:
        with urllib.request.urlopen(zadanie, timeout=limit) as odp:
            return odp.status, odp.read(200_000).decode("utf-8", "replace"), time.monotonic() - start
    except urllib.error.HTTPError as blad:
        return blad.code, "", time.monotonic() - start
    except Exception as blad:  # noqa: BLE001 — każdy błąd sieci to „brak odpowiedzi”
        return 0, str(blad)[:200], time.monotonic() - start


def json_z(tresc):
    try:
        dane = json.loads(tresc)
    except ValueError:
        return {}
    return dane if isinstance(dane, dict) else {}


def opis_bledu(kod, tresc):
    return f"HTTP {kod}" if kod else f"brak odpowiedzi ({tresc or 'timeout'})"


def kontrola_strony():
    kod, tresc, czas = pobierz(STRONA)
    if kod == 200 and "<html" in tresc.lower():
        return True, f"200 w {czas:.1f} s"
    return False, f"{STRONA} → {opis_bledu(kod, tresc)}" if kod != 200 else f"{STRONA} → 200, ale bez treści HTML"


def kontrola_api_zdrowia():
    kod, tresc, czas = pobierz(API_ZDROWIA)
    if kod == 200 and json_z(tresc).get("status") == "ok":
        return True, f"ok w {czas:.1f} s"
    return False, f"{API_ZDROWIA} → {opis_bledu(kod, tresc)}" if kod != 200 else f"{API_ZDROWIA} → status inny niż ok"


def kontrola_workera():
    kod, tresc, czas = pobierz(WORKER)
    dane = json_z(tresc)
    if kod == 200 and dane.get("status") == "ok" and dane.get("db") is True:
        return True, f"ok w {czas:.1f} s"
    return False, f"{WORKER} → {opis_bledu(kod, tresc)}" if kod != 200 else f"{WORKER} → baza D1 niedostępna"


def kontrola_generatora(port):
    kod, tresc, _ = pobierz(f"http://127.0.0.1:{port}/stan", limit=10)
    dane = json_z(tresc)
    if kod == 200 and dane.get("ok") and dane.get("sekret_ustawiony"):
        return True, "ok"
    return False, f"generator PDF /stan → {opis_bledu(kod, tresc) if kod != 200 else 'stan niepoprawny (ok albo sekret)'}"


def kontrola_engine(port):
    kod, tresc, _ = pobierz(f"http://127.0.0.1:{port}/stan", limit=10)
    dane = json_z(tresc)
    if kod == 200 and dane.get("ok") and dane.get("plugin"):
        return True, "ok"
    if kod == 200 and dane.get("ok"):
        return False, "engine /stan: brak plugin Danaco Core CRS — analizy są odrzucane"
    return False, f"engine /stan → {opis_bledu(kod, tresc)}"


def wolny_port():
    with socket.socket() as gniazdo:
        gniazdo.bind(("127.0.0.1", 0))
        return gniazdo.getsockname()[1]


def czekaj_na_porty(porty, proces, limit_s):
    """True, gdy wszystkie porty lokalne przyjmują połączenia, zanim proces ssh się zakończy."""
    zegar = threading.Event()
    koniec = time.monotonic() + limit_s
    oczekujace = set(porty)
    while oczekujace and time.monotonic() < koniec and proces.poll() is None:
        for port in sorted(oczekujace):
            with contextlib.suppress(OSError), socket.create_connection(("127.0.0.1", port), timeout=1):
                oczekujace.discard(port)
        if oczekujace:
            zegar.wait(0.25)
    return not oczekujace


@contextlib.contextmanager
def tunel_ssh():
    """Tunel SSH do danaco-server: (port lokalny generatora, port lokalny engine). Błąd: RuntimeError."""
    klucz, znane = katalog_poswiadczen("ssh-klucz"), katalog_poswiadczen("znane-hosty")
    if not klucz or not znane:
        raise RuntimeError("brak poświadczeń SSH (ssh-klucz, znane-hosty)")
    port_g, port_s = wolny_port(), wolny_port()
    polecenie = [
        "ssh", "-F", "/dev/null", "-N", "-T", "-o", "BatchMode=yes", "-o", "ExitOnForwardFailure=yes",
        "-o", f"ConnectTimeout={LIMIT_S}", "-o", "ServerAliveInterval=5", "-o", "ServerAliveCountMax=2",
        "-o", "IdentitiesOnly=yes", "-o", "StrictHostKeyChecking=yes", "-o", f"UserKnownHostsFile={znane}",
        "-i", klucz,
        "-L", f"127.0.0.1:{port_g}:127.0.0.1:{PORT_GENERATORA}", "-L", f"127.0.0.1:{port_s}:127.0.0.1:{PORT_ENGINE}",
        f"{SSH_UZYTKOWNIK}@{SSH_HOST}",
    ]
    proces = subprocess.Popen(polecenie, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    try:
        if not czekaj_na_porty((port_g, port_s), proces, LIMIT_S + 5):
            proces.terminate()
            try:
                blad = proces.communicate(timeout=5)[1]
            except subprocess.TimeoutExpired:
                proces.kill()
                blad = proces.communicate()[1]
            raise RuntimeError(f"ssh {SSH_UZYTKOWNIK}@{SSH_HOST}: {' '.join((blad or 'brak odpowiedzi w limicie czasu').split())[:200]}")
        yield port_g, port_s
    finally:
        if proces.poll() is None:
            proces.terminate()
            try:
                proces.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proces.kill()
                proces.wait()
        if proces.stderr:
            proces.stderr.close()


def zbierz_wyniki():
    """{nazwa kontroli: (ok, opis)}; None przy kontroli niewykonanej, bo tunel SSH nie powstał."""
    wyniki = {"strona": kontrola_strony(), "api-zdrowia": kontrola_api_zdrowia(), "worker": kontrola_workera()}
    try:
        with tunel_ssh() as (port_g, port_s):
            wyniki["tunel-ssh"] = (True, "ok")
            wyniki["generator-pdf"] = kontrola_generatora(port_g)
            wyniki["engine"] = kontrola_engine(port_s)
    except RuntimeError as blad:
        wyniki["tunel-ssh"] = (False, str(blad))
        wyniki["generator-pdf"] = wyniki["engine"] = None
    return wyniki


def ocen(stan, wyniki, teraz):
    """Stan po kontroli (liczniki porażek) i lista powiadomień [(rodzaj, nazwa, opis, od)].

    Rodzaje: alarm (po PROG_PORAZEK kolejnych porażek), przypomnienie (co PRZYPOMNIENIE_S, dopóki trwa),
    odnowienie (pierwsza udana kontrola po alarmie). Flagi „alarmowano” ustawia dopiero zastosuj()."""
    nowy = {k: dict(v) for k, v in stan.items()}
    powiadomienia = []
    for nazwa, wynik in wyniki.items():
        if wynik is None:
            continue
        ok, opis = wynik
        wpis = nowy.setdefault(nazwa, {})
        if ok:
            if wpis.get("alarmowano"):
                powiadomienia.append(("odnowienie", nazwa, opis, wpis.get("od", teraz)))
            else:
                nowy[nazwa] = {}
            continue
        wpis["porazki"] = wpis.get("porazki", 0) + 1
        wpis.setdefault("od", teraz)
        if not wpis.get("alarmowano") and wpis["porazki"] >= PROG_PORAZEK:
            powiadomienia.append(("alarm", nazwa, opis, wpis["od"]))
        elif wpis.get("alarmowano") and teraz - wpis.get("ostatni_alarm", 0) >= PRZYPOMNIENIE_S:
            powiadomienia.append(("przypomnienie", nazwa, opis, wpis["od"]))
    return nowy, powiadomienia


def zastosuj(stan, powiadomienia, teraz):
    """Oznacza powiadomienia jako wysłane: flaga alarmu i czas albo wyzerowanie po odnowieniu."""
    for rodzaj, nazwa, _, _ in powiadomienia:
        if rodzaj == "odnowienie":
            stan[nazwa] = {}
        else:
            stan[nazwa].update({"alarmowano": True, "ostatni_alarm": teraz})
    return stan


def czas_utc(epoch):
    return time.strftime("%H:%M:%S", time.gmtime(epoch))


def tresc_wiadomosci(powiadomienia, teraz):
    """(temat, treść) jednej wiadomości zbiorczej z całego przebiegu."""
    alarmy = [p for p in powiadomienia if p[0] != "odnowienie"]
    odnowienia = [p for p in powiadomienia if p[0] == "odnowienie"]
    if alarmy:
        temat = f"[ALARM] e-kancelaria.app (monitoring zewnętrzny) — {len(alarmy)} problem(y)"
    else:
        temat = "[OK] e-kancelaria.app (monitoring zewnętrzny) — usterki odnowione"
    wiersze = []
    for rodzaj, nazwa, opis, od in alarmy:
        przypomnienie = " (przypomnienie)" if rodzaj == "przypomnienie" else ""
        wiersze.append(f"- {NAZWY.get(nazwa, nazwa)}{przypomnienie}: {opis}; trwa od {czas_utc(od)} UTC ({max(1, int((teraz - od) // 60))} min)")
    for _, nazwa, _, od in odnowienia:
        wiersze.append(f"- ODNOWIONO: {NAZWY.get(nazwa, nazwa)} działa; usterka trwała {max(1, int((teraz - od) // 60))} min")
    tresc = ("Monitoring zewnętrzny e-kancelaria.app (danaco-nexus, co 5 min) zgłasza:\n\n" + "\n".join(wiersze) +
             "\n\nTen sam alarm wraca najwyżej co " + f"{PRZYPOMNIENIE_S // 3600} h, dopóki usterka trwa. "
             "Monitor wewnętrzny: /usr/local/sbin/ekancelaria-monitor.py na danaco-server.\n")
    return temat, tresc


def kontekst_tls(host):
    """Certyfikat serwera pocztowego jest sprawdzany, poza połączeniem z adresem lokalnym."""
    if host in ("127.0.0.1", "localhost", "::1"):
        return ssl._create_unverified_context()
    return ssl.create_default_context()


def wyslij(temat, tresc):
    """Wysyłka przez serwer pocztowy nexusa: port 465 z TLS od początku, inny port z STARTTLS."""
    wiadomosc = EmailMessage()
    wiadomosc["From"], wiadomosc["To"], wiadomosc["Subject"] = NADAWCA, ODBIORCA, temat
    wiadomosc.set_content(tresc)
    haslo_plik = katalog_poswiadczen("smtp-haslo")
    kontekst = kontekst_tls(SMTP_HOST)
    if SMTP_PORT == 465:
        polaczenie = smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, timeout=30, context=kontekst)
    else:
        polaczenie = smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=30)
    with polaczenie:
        if SMTP_PORT != 465:
            polaczenie.starttls(context=kontekst)
        if SMTP_UZYTKOWNIK and haslo_plik:
            with open(haslo_plik, encoding="utf-8") as plik:
                polaczenie.login(SMTP_UZYTKOWNIK, plik.read().strip())
        polaczenie.send_message(wiadomosc)


def wczytaj_stan():
    try:
        with open(os.path.join(STAN_KATALOG, "stan.json"), encoding="utf-8") as plik:
            stan = json.load(plik)
    except (OSError, ValueError):
        return {}
    return stan if isinstance(stan, dict) else {}


def zapisz_stan(stan, teraz):
    os.makedirs(STAN_KATALOG, exist_ok=True)
    tymczasowy = os.path.join(STAN_KATALOG, "stan.json.nowy")
    with open(tymczasowy, "w", encoding="utf-8") as plik:
        json.dump(stan, plik, ensure_ascii=False, indent=1)
    os.replace(tymczasowy, os.path.join(STAN_KATALOG, "stan.json"))
    with open(os.path.join(STAN_KATALOG, "ostatni-bieg"), "w", encoding="utf-8") as plik:
        plik.write(time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(teraz)) + "\n")


def main(argv=None, zegar=time.time):
    argumenty = sys.argv[1:] if argv is None else argv
    nieznane = [a for a in argumenty if a not in ("--test-run", "--test-mail")]
    if nieznane:
        print(f"nieznana opcja: {nieznane[0]} (opcje: --test-run, --test-mail)", file=sys.stderr)
        return 2
    if "--test-mail" in argumenty:
        wyslij("[TEST] e-kancelaria.app (monitoring zewnętrzny)", "Próbna wiadomość monitoringu zewnętrznego z danaco-nexus.\n")
        print("wiadomość próbna wysłana")
        return 0
    wyniki = zbierz_wyniki()
    for nazwa, wynik in wyniki.items():
        stan_tekst = "pominięto (brak tunelu)" if wynik is None else ("ok" if wynik[0] else "BŁĄD") + f" — {wynik[1]}"
        print(f"{NAZWY.get(nazwa, nazwa)}: {stan_tekst}")
    if "--test-run" in argumenty:
        print(f"proba: bledow={sum(1 for w in wyniki.values() if w and not w[0])} (bez poczty i bez stanu)")
        return 0
    teraz = zegar()
    stan, powiadomienia = ocen(wczytaj_stan(), wyniki, teraz)
    if powiadomienia:
        temat, tresc = tresc_wiadomosci(powiadomienia, teraz)
        try:
            wyslij(temat, tresc)
        except (OSError, smtplib.SMTPException) as blad:
            zapisz_stan(stan, teraz)
            print(f"BŁĄD wysyłki poczty: {blad}", file=sys.stderr)
            return 1
        stan = zastosuj(stan, powiadomienia, teraz)
    zapisz_stan(stan, teraz)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
