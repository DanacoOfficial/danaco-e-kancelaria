#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Pełny test e-kancelaria.app prawdziwą płatnością (Stripe live), produkt po produkcie.

Dla każdego wybranego produktu skrypt:
  1. tworzy zamówienie jak witryna (Worker /cases, /dokupienie albo /produkty/zamow, potem Stripe Checkout),
  2. wypisuje odnośnik do płatności — płaci właściciel, skrypt niczego sam nie płaci,
  3. czeka na webhook (stan zamówienia w D1),
  4. sprawdza D1 (zamówienie, dostęp, abonament, analiza), usługę analiz CLI, pocztę (dziennik poczty) i PDF,
  5. na końcu, tylko z flagą --zwrot, zwraca płatności przez Stripe API i kończy subskrypcje.

Bez --zwrot skrypt NIC nie zwraca i niczego nie anuluje w Stripe. Abonament zakupiony w teście trzeba wtedy
anulować ręcznie (panel konta albo Stripe), inaczej odnowi się za miesiąc.

Uruchomienie (danaco-server, konto admin; plik env skrypt czyta sam przez sudo, ssh do nexusa idzie jako admin):
  python3 tools/e-kancelaria/skrypty/test-platnosci-na-zywo.py --email adres@example.com --produkty basic,pro,lexarena-solo
  python3 tools/e-kancelaria/skrypty/test-platnosci-na-zywo.py --email adres@example.com --wszystkie --zwrot
  python3 tools/e-kancelaria/skrypty/test-platnosci-na-zywo.py --tryb-sucha --wszystkie        (plan testu, bez sieci)
  python3 tools/e-kancelaria/skrypty/test-platnosci-na-zywo.py --tylko-kontrola                (stan środowiska bez zamówień)

D1 jest czytane przez wrangler na danaco-nexus (tylko SELECT). Sekretów skrypt nie wypisuje.
Kod wyjścia: 0 = wszystkie sprawdzenia zaliczone, 1 = są niezaliczone, 2 = błąd użycia albo środowiska.
"""
import argparse
import base64
import json
import os
import re
import select
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

KATALOG = os.path.dirname(os.path.abspath(__file__))
ENV_PLIK = "/etc/danaco/secrets/e-kancelaria-app/ekancelaria.env"
WITRYNA = "https://e-kancelaria.app"
WORKER = "https://api.e-kancelaria.app"
ADRES_ANALIZ = "http://127.0.0.1:8792"
GENERATOR = "http://127.0.0.1:3500"
NEXUS = "danaco-nexus"
BAZA_ID = "38ccea44-ade4-41aa-934a-2e3c6bb9d57b"
DZIENNIK_PROXY = "/danaco-server/danaco-services/logs/danaco-e-kancelaria/production/proxy/ekancelaria-analysis-proxy.log"

# Pakiety kreatora: id -> (cena w groszach, pismo w wyniku, konsultacja).
PAKIETY = {
    "basic": (14_900, False, False),
    "standard": (29_900, False, False),
    "pro": (39_900, True, False),
    "enterprise": (44_900, False, False),
    "pakiet-sprawy": (54_900, True, False),
    "konsultacja-ekspercka": (100_000, True, True),
}
DOKUPIENIA = {"rozbudowa-analizy": 14_900, "lex-boost": 9_900, "lex-boost-plus": 19_900}
NOWE = {
    "b2b-starter": "kredyty-b2b", "b2b-professional": "kredyty-b2b", "b2b-enterprise": "kredyty-b2b",
    "pakiet-rodzinny": "abonament", "lexarena-solo": "lexarena", "lexarena-live": "lexarena",
    "lexarena-premium": "lexarena", "analiza-vip": "vip",
}
LIMITY_LEXARENY = {"lexarena-solo": (1, 20), "lexarena-live": (1, 30), "lexarena-premium": (3, 30)}
LIMITY_ABONAMENTU = {"pakiet-rodzinny": None}
# Produkty bez ceny na stronie (Worker: cenaGr null); zakup włącza dopiero wiersz w produkty_ceny, więc brak ceny nie jest błędem.
BEZ_CENY_NA_STRONIE = {"pakiet-rodzinny"}
# Pakiety kredytów B2B: liczba kredytów dopisywanych do konta (zakup wymaga sesji konta, --ciasteczko-konta).
KREDYTY_B2B = {"b2b-starter": 5_000, "b2b-professional": 25_000, "b2b-enterprise": 100_000}
WSZYSTKIE = list(PAKIETY) + list(DOKUPIENIA) + list(NOWE)
OPIS_SPRAWY = ("TEST PŁATNOŚCI OPERATORA (nie klient). Nakaz zapłaty z e-sądu na 2400 zł, umowa z 2019 r., "
               "ostatnia płatność w 2020 r. Czy mogę wnieść sprzeciw i podnieść zarzut przedawnienia?")


class Blad(Exception):
    pass


def pauza(sekundy: float) -> None:
    """Czekanie bez time.sleep: select na pustych deskryptorach działa jak licznik czasu."""
    select.select([], [], [], sekundy)


def czytaj_plik_srodowiska(plik: str) -> str:
    """Treść pliku env: bezpośrednio, a przy braku uprawnień przez sudo (konto admin). Nic nie jest wypisywane."""
    try:
        with open(plik, encoding="utf-8") as f:
            return f.read()
    except PermissionError:
        p = subprocess.run(["sudo", "-n", "/usr/bin/python3", "-c", "import sys; sys.stdout.write(open(sys.argv[1], encoding='utf-8').read())", plik],
                           capture_output=True, text=True)
        if p.returncode != 0:
            raise Blad(f"brak dostępu do {plik} (sudo: {p.stderr.strip()[:80]})")
        return p.stdout


def wczytaj_env(plik: str = ENV_PLIK) -> dict:
    tresc = czytaj_plik_srodowiska(plik)
    wynik = {}
    for linia in tresc.splitlines():
        if "=" in linia and not linia.lstrip().startswith("#"):
            k, v = linia.split("=", 1)
            wynik[k.strip()] = v.strip().strip('"').strip("'")
    return wynik


def wersja_dokumentow() -> str:
    """Wersja regulaminu i OWU z wersje.ts witryny (format nazwa:RRRR-MM-DD;...), zgodna z kreatorem."""
    plik = os.path.join(KATALOG, "..", "..", "..", "apps", "e-kancelaria", "aplikacja", "src", "data", "legal", "wersje.ts")
    try:
        with open(plik, encoding="utf-8") as f:
            pary = re.findall(r"\"?([a-z-]+)\"?\s*:\s*\"(\d{4}-\d{2}-\d{2})\"", f.read())
    except OSError:
        pary = []
    return ";".join(f"{n}:{d}" for n, d in pary) or "regulamin:2026-10-07;owu:2026-10-07"


def zgody() -> dict:
    return {"regulamin": True, "owu": True, "rodo": True, "zadanieSwiadczenia": True, "utrataOdstapienia": True,
            "newsletter": False, "wersja": wersja_dokumentow()}


def zadanie(adres: str, metoda: str = "GET", dane=None, naglowki=None, sekunda: int = 60) -> tuple:
    """(kod, treść JSON albo bajty). Błędy HTTP zwracane jako kod, błędy sieci jako Blad."""
    cialo = json.dumps(dane).encode() if dane is not None else None
    n = {"User-Agent": "ekancelaria-test-platnosci/1", **(naglowki or {})}
    if cialo is not None:
        n.setdefault("Content-Type", "application/json")
    zad = urllib.request.Request(adres, data=cialo, method=metoda, headers=n)
    try:
        with urllib.request.urlopen(zad, timeout=sekunda) as o:
            surowe, kod = o.read(), o.status
    except urllib.error.HTTPError as e:
        surowe, kod = e.read(), e.code
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        raise Blad(f"{metoda} {adres}: {e}")
    try:
        return kod, json.loads(surowe)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return kod, surowe


def d1(sql: str) -> list:
    """Wyniki kolejnych instrukcji SELECT z produkcyjnego D1 (wrangler na nexusie); każda instrukcja = lista wierszy."""
    if not re.match(r"^\s*select\b", sql, re.I) or re.search(r"\b(insert|update|delete|drop|alter|create|replace)\b", sql, re.I):
        raise Blad("d1(): dozwolone wyłącznie SELECT")
    b64 = base64.b64encode(sql.encode()).decode()
    cfg = ("printf 'name=\"x\"\\ncompatibility_date=\"2024-11-01\"\\n[[d1_databases]]\\nbinding=\"DB\"\\n"
           f"database_name=\"lexai-db\"\\ndatabase_id=\"{BAZA_ID}\"\\n' > wrangler.toml")
    komenda = ("set -a; . /etc/danaco/secrets/api/cloudflare.env; set +a; export CLOUDFLARE_API_TOKEN=$DANACO_CF_API_TOKEN "
               f"CLOUDFLARE_ACCOUNT_ID=$DANACO_CF_ID_KONTA; mkdir -p /tmp/test-platnosci-d1 && cd /tmp/test-platnosci-d1 && {cfg} && "
               f"SQL=$(echo {b64} | base64 -d) && WRANGLER_SEND_METRICS=false wrangler d1 execute lexai-db --remote --json --command \"$SQL\" 2>&1")
    p = subprocess.run(["ssh", "-o", "BatchMode=yes", NEXUS, komenda], capture_output=True, text=True, timeout=180)
    try:
        dane = json.loads(p.stdout)
    except json.JSONDecodeError:
        raise Blad("D1: nieczytelna odpowiedź wranglera: " + (p.stdout or p.stderr)[:200])
    if isinstance(dane, dict):
        raise Blad("D1: " + json.dumps(dane.get("error", dane))[:200])
    return [w.get("results", []) for w in dane]


def wiersze(sql: str) -> list:
    return d1(sql)[0]


def lista_sql(wartosci) -> str:
    return ",".join("'" + re.sub(r"[^A-Za-z0-9_-]", "", str(w)) + "'" for w in wartosci) or "''"


class Stripe:
    """Klient Stripe API: odczyt zawsze, zapisy (zwrot, anulowanie subskrypcji) tylko metodą zwroty()."""

    def __init__(self, klucz: str):
        self.klucz = klucz

    def _wywolaj(self, sciezka: str, metoda: str = "GET", dane: dict = None, idempotencja: str = ""):
        adres = "https://api.stripe.com/v1/" + sciezka.lstrip("/")
        cialo = urllib.parse.urlencode(dane or {}, doseq=True).encode() if dane is not None else None
        naglowki = {"Authorization": "Bearer " + self.klucz}
        if idempotencja:
            naglowki["Idempotency-Key"] = idempotencja
        zad = urllib.request.Request(adres, data=cialo, method=metoda, headers=naglowki)
        try:
            with urllib.request.urlopen(zad, timeout=30) as o:
                return json.loads(o.read())
        except urllib.error.HTTPError as e:
            raise Blad(f"Stripe {metoda} {sciezka}: {e.code} {e.read()[:160]!r}")

    def odczyt(self, sciezka: str, **parametry):
        return self._wywolaj(sciezka + ("?" + urllib.parse.urlencode(parametry, doseq=True) if parametry else ""))

    def zwrot(self, platnosc: dict, klucz: str):
        return self._wywolaj("refunds", "POST", platnosc, idempotencja=klucz)

    def anuluj_subskrypcje(self, subskrypcja: str):
        return self._wywolaj(f"subscriptions/{urllib.parse.quote(subskrypcja)}", "DELETE", {})


def platnosc_sesji(stripe: Stripe, sesja_id: str) -> dict:
    """Parametry zwrotu dla sesji Checkout: payment_intent, a dla subskrypcji (bez niego) opłacona faktura."""
    s = stripe.odczyt(f"checkout/sessions/{sesja_id}", **{"expand[]": "invoice"})
    if s.get("payment_intent"):
        return {"payment_intent": s["payment_intent"]}
    faktura = s.get("invoice") if isinstance(s.get("invoice"), dict) else {}
    if faktura.get("payment_intent"):
        return {"payment_intent": faktura["payment_intent"]}
    if faktura.get("charge"):
        return {"charge": faktura["charge"]}
    raise Blad(f"sesja {sesja_id[:14]}… nie ma płatności do zwrotu")


class Pozycja:
    """Jeden testowany produkt: zamówienie, odnośnik, wyniki sprawdzeń."""

    def __init__(self, produkt: str):
        self.produkt = produkt
        self.rodzaj = ("pakiet" if produkt in PAKIETY else "dokupienie" if produkt in DOKUPIENIA else NOWE[produkt])
        self.id = ""
        self.sprawa = ""
        self.token = ""
        self.token_sprawy = ""
        self.kwota_gr = 0
        self.waluta = "pln"
        self.link = ""
        self.sesja = ""
        self.oplacona = False
        self.start = time.time()
        self.kontrole = []
        self.pominiete = ""
        self.analiza_ukonczona = False

    def zapisz(self, nazwa: str, ok: bool, szczegol: str = "") -> bool:
        self.kontrole.append((nazwa, ok, szczegol))
        return ok

    @property
    def zaliczone(self) -> bool:
        return not self.pominiete and all(k[1] for k in self.kontrole) and bool(self.kontrole)


def plan_testu(produkty: list, dokupienia: bool) -> list:
    """Kolejność zamówień: dokupienia po pakiecie 'pro' (potrzebują jego ukończonej analizy)."""
    wynik = [p for p in produkty if p not in DOKUPIENIA]
    if dokupienia:
        wynik += [p for p in produkty if p in DOKUPIENIA]
    return wynik


def oczekiwana_poczta(p: Pozycja) -> list:
    """Rodzaje wiadomości w dzienniku poczty, które po zakupie muszą być wysłane (ok = 1)."""
    if p.rodzaj in ("pakiet", "dokupienie"):
        podstawowe = ["potwierdzenie-zamowienia", "wynik-gotowy"]
        return podstawowe + (["konsultacja-klient", "konsultacja-operator"] if p.produkt == "konsultacja-ekspercka" else [])
    wspolne = ["zamowienie-produktu", "zamowienie-produktu-operator"]
    return wspolne + (["wynik-gotowy"] if p.rodzaj == "vip" else [])


def oczekiwane_pdf(p: Pozycja) -> list:
    """Dokumenty PDF dostępne z odsyłaczy w mailu z wynikiem."""
    if p.rodzaj == "pakiet":
        return ["raport"] + (["pismo"] if PAKIETY[p.produkt][1] else [])
    if p.rodzaj in ("dokupienie", "vip"):
        return ["raport"] + (["pismo"] if p.rodzaj == "vip" else [])
    return []


class Test:
    def __init__(self, a, env):
        self.a = a
        self.env = env
        self.stripe = Stripe(env.get("STRIPE_SECRET_KEY", ""))
        self.sekret = env.get("WORKER_SECRET", "")
        self.pozycje = [Pozycja(p) for p in plan_testu(a.lista, not a.bez_dokupien)]

    def log(self, tekst: str = "") -> None:
        print(tekst, flush=True)

    # ── kontrola środowiska ──────────────────────────────────────────────
    def kontrola_srodowiska(self) -> bool:
        ok = True
        def wynik(nazwa, warunek, szczegol=""):
            nonlocal ok
            ok = ok and warunek
            self.log(f"  [{'ok' if warunek else 'BŁĄD'}] {nazwa}{' — ' + szczegol if szczegol else ''}")
        for adres, nazwa in ((WORKER + "/health", "Worker /health"), (WITRYNA + "/api/health", "witryna /api/health")):
            try:
                kod, _ = zadanie(adres, sekunda=20)
                wynik(nazwa, kod == 200, f"HTTP {kod}")
            except Blad as e:
                wynik(nazwa, False, str(e)[:100])
        try:
            kod, stan = zadanie(ADRES_ANALIZ + "/stan", sekunda=10)
            wynik("usługa analiz CLI /stan", kod == 200 and bool(stan.get("plugin")), f"w_toku={stan.get('licznik', {}).get('w_toku')}, plugin={'tak' if stan.get('plugin') else 'BRAK'}")
        except Blad as e:
            wynik("usługa analiz CLI /stan", False, str(e)[:100])
        try:
            kod, _ = zadanie(GENERATOR + "/stan", sekunda=10)
            wynik("generator PDF /stan", kod == 200, f"HTTP {kod}")
        except Blad as e:
            wynik("generator PDF /stan", False, str(e)[:100])
        try:
            tabele = {w["name"] for w in wiersze("SELECT name FROM sqlite_master WHERE type='table'")}
            brak = {"zamowienia_produktow", "abonamenty", "lexarena_dostepy", "produkty_ceny"} - tabele
            wynik("migracja D1 sprzedaży", not brak, "brak: " + ", ".join(sorted(brak)) if brak else "tabele są")
        except Blad as e:
            wynik("migracja D1 sprzedaży", False, str(e)[:100])
        try:
            punkty = self.stripe.odczyt("webhook_endpoints", limit=100)["data"]
            nasz = [e for e in punkty if "e-kancelaria.app/api/stripe/webhook" in e.get("url", "")]
            zdarzenia = set(nasz[0].get("enabled_events", [])) if nasz else set()
            potrzebne = {"checkout.session.completed", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed",
                         "charge.refunded", "charge.dispute.created", "charge.dispute.closed", "invoice.paid", "invoice.payment_failed",
                         "customer.subscription.updated", "customer.subscription.deleted"}
            brak = potrzebne - zdarzenia if "*" not in zdarzenia else set()
            wynik("webhook Stripe: zdarzenia", bool(nasz) and not brak, "brak: " + ", ".join(sorted(brak)) if brak else "komplet")
        except Blad as e:
            wynik("webhook Stripe: zdarzenia", False, str(e)[:100])
        try:
            kod, oferta = zadanie(WORKER + "/oferta/produkty", sekunda=20)
            dostepne = {x["id"]: x["dostepny"] for x in oferta["produkty"]} if kod == 200 else {}
            niedostepne = [i for i in NOWE if not dostepne.get(i) and i not in BEZ_CENY_NA_STRONIE]
            szczegol = f"HTTP {kod} (Worker bez wersji ze sprzedażą?)" if kod != 200 else (
                "bez ceny (zakup wyłączony): " + ", ".join(niedostepne) if niedostepne else "wszystkie dostępne")
            wynik("oferta produktów", kod == 200 and not niedostepne, szczegol)
            self.dostepne = dostepne
        except Blad as e:
            wynik("oferta produktów", False, str(e)[:100])
            self.dostepne = {}
        return ok

    # ── tworzenie zamówień ───────────────────────────────────────────────
    def utworz(self, p: Pozycja, rodzic: Pozycja = None) -> None:
        a = self.a
        if p.rodzaj == "pakiet":
            kod, d = zadanie(WORKER + "/cases", "POST", {
                "email": a.email, "category": "windykacja", "subtype": "nakaz-zaplaty", "answers": {"opis": OPIS_SPRAWY},
                "plan": p.produkt, "zgody": zgody()})
            if kod != 200:
                raise Blad(f"/cases: {kod} {d}")
            p.sprawa, p.id, p.token_sprawy = d["caseId"], d["caseId"], d["accessToken"]
            p.kwota_gr = PAKIETY[p.produkt][0]
            k, s = zadanie(WITRYNA + "/api/stripe/checkout", "POST", {
                "email": a.email, "category": "windykacja", "amount": p.kwota_gr, "planId": p.produkt, "caseId": p.sprawa,
                "accessToken": p.token_sprawy},
                {"Origin": WITRYNA})
            if k != 200 or "url" not in s:
                raise Blad(f"/api/stripe/checkout: {k} {s}")
            p.link = s["url"]
        elif p.rodzaj == "dokupienie":
            if not rodzic or not rodzic.oplacona:
                raise Blad("dokupienie wymaga opłaconego i ukończonego pakietu 'pro'")
            k, d = zadanie(WORKER + "/dokupienie", "POST", {
                "rodzic": rodzic.sprawa, "token": rodzic.token_sprawy, "rodzaj": p.produkt, "zgody": zgody(),
                "opis": "Test płatności operatora: nowa okoliczność do rozbudowy analizy (co najmniej dwadzieścia znaków)."})
            if k != 200:
                raise Blad(f"/dokupienie: {k} {d}")
            p.sprawa, p.id, p.token_sprawy = d["caseId"], d["caseId"], d["accessToken"]
            p.kwota_gr = DOKUPIENIA[p.produkt]
            k, s = zadanie(WITRYNA + "/api/stripe/checkout", "POST", {
                "email": a.email, "category": d["kategoria"], "amount": p.kwota_gr, "planId": p.produkt, "caseId": p.sprawa,
                "accessToken": p.token_sprawy},
                {"Origin": WITRYNA})
            if k != 200 or "url" not in s:
                raise Blad(f"/api/stripe/checkout: {k} {s}")
            p.link = s["url"]
        else:
            if not self.dostepne.get(p.produkt):
                p.pominiete = "zakup wyłączony (brak ceny w produkty_ceny)"
                return
            naglowki = None
            if p.rodzaj == "kredyty-b2b":
                if not a.ciasteczko_konta:
                    p.pominiete = "pakiet kredytów B2B kupuje się z konta: podaj --ciasteczko-konta"
                    return
                naglowki = {"Cookie": "ek_session=" + a.ciasteczko_konta}
            dane = {"kategoria": "windykacja", "opis": OPIS_SPRAWY} if p.rodzaj == "vip" else (
                {"firma": "Test płatności sp. z o.o."} if p.rodzaj == "kredyty-b2b" else {})
            k, d = zadanie(WORKER + "/produkty/zamow", "POST", {"produkt": p.produkt, "email": a.email, "zgody": zgody(), "dane": dane}, naglowki)
            if k != 200:
                raise Blad(f"/produkty/zamow: {k} {d}")
            p.id, p.token, p.kwota_gr, p.waluta = d["zamowienieId"], d["token"], d["kwotaGr"], d["waluta"]
            p.sprawa, p.token_sprawy = d.get("caseId", ""), d.get("caseToken", "")
            k, s = zadanie(WITRYNA + "/api/stripe/produkt", "POST", {"zamowienieId": p.id, "token": p.token}, {"Origin": WITRYNA})
            if k != 200 or "url" not in s:
                raise Blad(f"/api/stripe/produkt: {k} {s}")
            p.link = s["url"]
        p.start = time.time()

    # ── oczekiwanie na płatność i webhook ────────────────────────────────
    def czekaj_na_platnosci(self, oczekujace: list) -> None:
        koniec = time.time() + self.a.czekaj * 60
        while oczekujace and time.time() < koniec:
            przypadki = [p for p in oczekujace if p.rodzaj in ("pakiet", "dokupienie")]
            produkty = [p for p in oczekujace if p.rodzaj not in ("pakiet", "dokupienie")]
            wyniki = d1(
                f"SELECT id, status, stripe_session_id FROM cases WHERE id IN ({lista_sql(p.sprawa for p in przypadki)}) AND status != 'pending'; "
                f"SELECT id, status, stripe_session_id FROM zamowienia_produktow WHERE id IN ({lista_sql(p.id for p in produkty)}) AND status = 'oplacone'")
            gotowe = {w["id"]: w for lista in wyniki for w in lista}
            for p in list(oczekujace):
                w = gotowe.get(p.sprawa if p in przypadki else p.id)
                if w:
                    p.oplacona, p.sesja = True, w.get("stripe_session_id") or ""
                    oczekujace.remove(p)
                    self.log(f"  płatność {p.produkt}: webhook przyjęty po {int(time.time() - p.start)} s")
            if oczekujace:
                pauza(self.a.odstep)
        for p in oczekujace:
            p.zapisz("webhook po płatności", False, f"brak w ciągu {self.a.czekaj} min")

    # ── sprawdzenia ──────────────────────────────────────────────────────
    def sprawdz(self, p: Pozycja) -> None:
        if p.pominiete:
            return
        p.zapisz("webhook po płatności", p.oplacona, "stan zamówienia w D1")
        if not p.oplacona:
            return
        if p.rodzaj in ("pakiet", "dokupienie", "vip"):
            self.sprawdz_analize(p)
        if p.rodzaj in ("abonament", "lexarena", "vip", "kredyty-b2b"):
            self.sprawdz_zamowienie(p)
        self.sprawdz_poczte(p)
        self.sprawdz_pdf(p)
        if p.rodzaj == "lexarena" and self.a.sesja_lexarena:
            self.sprawdz_sesje_lexarena(p)
        if p.rodzaj == "kredyty-b2b" and self.a.klucz_api:
            self.sprawdz_api(p)

    def sprawdz_zamowienie(self, p: Pozycja) -> None:
        z = wiersze(f"SELECT status, platnosc, kwota_gr, waluta, obsluga_status, obsluga_termin_do, stripe_subscription_id FROM zamowienia_produktow WHERE id = '{lista_sql([p.id])[1:-1]}'")
        z = z[0] if z else {}
        p.zapisz("zamówienie opłacone w D1", z.get("status") == "oplacone" and z.get("platnosc") == "oplacona", f"{z.get('status')}/{z.get('platnosc')}")
        p.zapisz("kwota i waluta jak w zamówieniu", z.get("kwota_gr") == p.kwota_gr and z.get("waluta") == p.waluta, f"{z.get('kwota_gr')} {z.get('waluta')}")
        if p.rodzaj == "abonament":
            a = wiersze(f"SELECT status, limit_miesieczny, stripe_subscription_id FROM abonamenty WHERE zamowienie_id = '{lista_sql([p.id])[1:-1]}'")
            a = a[0] if a else {}
            p.zapisz("abonament aktywny z limitem planu", a.get("status") == "aktywny" and a.get("limit_miesieczny") == LIMITY_ABONAMENTU[p.produkt],
                     f"{a.get('status')}, limit={a.get('limit_miesieczny')}")
            p.zapisz("subskrypcja Stripe przypięta", bool(a.get("stripe_subscription_id")), a.get("stripe_subscription_id", "brak")[:14])
        elif p.rodzaj == "kredyty-b2b":
            r = wiersze(f"SELECT zmiana FROM kredyty_ruchy WHERE zamowienie_id = '{lista_sql([p.id])[1:-1]}' AND powod = 'zakup'")
            zmiana = (r[0] if r else {}).get("zmiana")
            p.zapisz("kredyty pakietu dopisane do konta", zmiana == KREDYTY_B2B[p.produkt], f"zmiana={zmiana}")
        elif p.rodzaj == "lexarena":
            d = wiersze(f"SELECT sesji_limit, rund_limit, dostep_do FROM lexarena_dostepy WHERE zamowienie_id = '{lista_sql([p.id])[1:-1]}'")
            d = d[0] if d else {}
            sesje, rundy = LIMITY_LEXARENY[p.produkt]
            p.zapisz("dostęp LexArena z limitami pakietu", d.get("sesji_limit") == sesje and d.get("rund_limit") == rundy and (d.get("dostep_do") or 0) > time.time() * 1000,
                     f"sesje={d.get('sesji_limit')}, rundy={d.get('rund_limit')}")
        else:
            termin_s = (z.get("obsluga_termin_do") or 0) / 1000
            p.zapisz("termin obsługi VIP około 72 h", 60 * 3600 < termin_s - time.time() < 73 * 3600,
                     f"do {time.strftime('%Y-%m-%d %H:%M', time.gmtime(termin_s)) if termin_s else 'brak'} UTC")

    def sprawdz_analize(self, p: Pozycja) -> None:
        przed = self.licznik_analiz()
        koniec = time.time() + self.a.czekaj_analiza * 60
        status = ""
        w = []
        while time.time() < koniec:
            w = wiersze(f"SELECT status, plan, platnosc, stripe_session_id FROM cases WHERE id = '{lista_sql([p.sprawa])[1:-1]}'")
            status = (w[0] if w else {}).get("status", "")
            if status in ("completed", "error", "refunded"):
                break
            pauza(self.a.odstep * 2)
        w = w[0] if w else {}
        p.zapisz("sprawa opłacona w D1", w.get("platnosc") == "oplacona" and bool(w.get("stripe_session_id")), f"platnosc={w.get('platnosc')}")
        p.analiza_ukonczona = status == "completed"
        p.zapisz("analiza ukończona", p.analiza_ukonczona, f"status={status or 'brak'}")
        biegi = wiersze(f"SELECT ok, kod, czas_ms, model, konto FROM analizy_cli WHERE case_id = '{lista_sql([p.sprawa])[1:-1]}' ORDER BY id")
        udany = [b for b in biegi if b.get("ok") == 1]
        p.zapisz("analiza CLI: bieg zakończony powodzeniem", bool(udany), f"biegi={len(biegi)}" + (f", {udany[-1]['czas_ms'] // 1000} s, {udany[-1]['model']}" if udany else ""))
        po = self.licznik_analiz()
        if przed is not None and po is not None:
            p.zapisz("analiza CLI: licznik wykonanych wzrósł", po >= przed + 1, f"{przed} -> {po}")
        if p.produkt == "konsultacja-ekspercka":
            k = wiersze(f"SELECT status FROM konsultacje WHERE case_id = '{lista_sql([p.sprawa])[1:-1]}'")
            p.zapisz("konsultacja zapisana w D1", bool(k), k[0]["status"] if k else "brak")

    def licznik_analiz(self):
        try:
            _, s = zadanie(ADRES_ANALIZ + "/stan", sekunda=10)
            return int(s["licznik"]["wykonane"])
        except (Blad, KeyError, TypeError, ValueError):
            return None

    def sprawdz_poczte(self, p: Pozycja) -> None:
        od = int((p.start - 60) * 1000)
        w = wiersze(f"SELECT rodzaj, adres, ok, blad FROM poczta_dziennik WHERE created_at >= {od} AND (adres = '{lista_sql([self.a.email])[1:-1]}' OR rodzaj LIKE '%operator%')")
        for rodzaj in oczekiwana_poczta(p):
            wyslane = [x for x in w if x["rodzaj"] == rodzaj]
            p.zapisz(f"poczta: {rodzaj}", any(x["ok"] == 1 for x in wyslane), "wysłana" if any(x["ok"] == 1 for x in wyslane) else (wyslane[0].get("blad") or "brak wpisu")[:80] if wyslane else "brak wpisu")

    def sprawdz_pdf(self, p: Pozycja) -> None:
        sprawa = p.sprawa
        if not sprawa or not oczekiwane_pdf(p):
            return
        for rodzaj in oczekiwane_pdf(p):
            adres = f"{WITRYNA}/api/{rodzaj}?id={sprawa}&token={p.token_sprawy}"
            try:
                kod, tresc = zadanie(adres, sekunda=120)
                ok = kod == 200 and isinstance(tresc, bytes) and tresc.startswith(b"%PDF")
                p.zapisz(f"PDF {rodzaj}", ok, f"HTTP {kod}, {len(tresc) if isinstance(tresc, bytes) else 0} B")
            except Blad as e:
                p.zapisz(f"PDF {rodzaj}", False, str(e)[:100])

    def sprawdz_sesje_lexarena(self, p: Pozycja) -> None:
        brief = OPIS_SPRAWY + " " + "Dysponuję wydrukiem umowy i korespondencją e-mail z wierzycielem; sprzeciw chcę oprzeć na przedawnieniu. " * 2
        def krok(nazwa, adres, dane):
            kod, d = zadanie(WORKER + adres, "POST", {"token": p.token, **dane}, sekunda=75)
            p.zapisz(nazwa, kod == 200, f"HTTP {kod}" if kod == 200 else f"HTTP {kod} {str(d)[:90]}")
            return d if kod == 200 else None
        try:
            nowa = krok("LexArena: nowa sesja", "/lexarena/sesje", {"zamowienie": p.id, "kategoria": "windykacja", "brief": brief})
            if not nowa:
                return
            sesja = nowa["sesjaId"]
            pierwsza = krok("LexArena: pierwsza runda (model CLI)", f"/lexarena/sesje/{sesja}/tura", {})
            if not pierwsza or not krok("LexArena: druga runda z odpowiedzią", f"/lexarena/sesje/{sesja}/tura", {"odpowiedz": "Sprzeciw opieram na przedawnieniu roszczenia (umowa z 2019 r., ostatnia płatność w 2020 r.)."}):
                return
            if krok("LexArena: raport, krok 1 (ocena)", f"/lexarena/sesje/{sesja}/raport", {"krok": 1}) and \
                    krok("LexArena: raport, krok 2 (skrypt)", f"/lexarena/sesje/{sesja}/raport", {"krok": 2}):
                kod, pdf = zadanie(f"{WITRYNA}/api/lexarena/raport?id={sesja}&token={p.token}", sekunda=120)
                p.zapisz("LexArena: raport PDF", kod == 200 and isinstance(pdf, bytes) and pdf.startswith(b"%PDF"), f"HTTP {kod}")
        except Blad as e:
            p.zapisz("LexArena: sesja", False, str(e)[:120])

    def sprawdz_api(self, p: Pozycja) -> None:
        naglowki = {"Authorization": "Bearer " + self.a.klucz_api}
        try:
            kod, l = zadanie(WORKER + "/v1/limity", naglowki=naglowki)
            saldo = l.get("kredyty") if isinstance(l, dict) else None
            p.zapisz("API: saldo kredytów konta", kod == 200 and isinstance(saldo, int) and saldo >= KREDYTY_B2B[p.produkt], f"HTTP {kod}, kredyty={saldo}")
            kod, d = zadanie(WORKER + "/v1/analizy", "POST", {"kategoria": "windykacja", "podtyp": "nakaz-zaplaty", "opis": OPIS_SPRAWY, "zakres": "analiza"}, naglowki)
            p.zapisz("API: analiza zlecona na kredyty", kod == 200 and "caseId" in d and isinstance(d.get("kredyty"), int) and d["kredyty"] < saldo, f"HTTP {kod}")
            if kod != 200:
                return
            koniec = time.time() + self.a.czekaj_analiza * 60
            status = ""
            while time.time() < koniec and status not in ("completed", "error"):
                _, w = zadanie(f"{WORKER}/v1/analizy/{d['caseId']}", naglowki=naglowki)
                status = w.get("status", "") if isinstance(w, dict) else ""
                if status not in ("completed", "error"):
                    pauza(self.a.odstep * 2)
            p.zapisz("API: wynik analizy", status == "completed", f"status={status}")
            if status == "completed":
                kod, pdf = zadanie(f"{WITRYNA}/api/raport?id={d['caseId']}&token={d['accessToken']}", sekunda=120)
                p.zapisz("API: raport PDF analizy", kod == 200 and isinstance(pdf, bytes) and pdf.startswith(b"%PDF"), f"HTTP {kod}")
        except Blad as e:
            p.zapisz("API: konto B2B", False, str(e)[:120])

    # ── zwroty ───────────────────────────────────────────────────────────
    def zwroty(self) -> None:
        self.log("\n== Zwroty (Stripe API)")
        for p in self.pozycje:
            if not p.oplacona or not p.sesja:
                continue
            try:
                if p.rodzaj == "abonament":
                    z = wiersze(f"SELECT stripe_subscription_id FROM zamowienia_produktow WHERE id = '{lista_sql([p.id])[1:-1]}'")
                    sub = (z[0] if z else {}).get("stripe_subscription_id")
                    if sub:
                        self.stripe.anuluj_subskrypcje(sub)
                        self.log(f"  {p.produkt}: subskrypcja anulowana")
                parametry = platnosc_sesji(self.stripe, p.sesja)
                zwrot = self.stripe.zwrot(parametry, f"test-platnosci-{p.sesja}")
                p.zapisz("zwrot w Stripe", zwrot.get("status") in ("succeeded", "pending"), f"{zwrot.get('id', '?')[:12]}… {zwrot.get('status')}")
            except Blad as e:
                p.zapisz("zwrot w Stripe", False, str(e)[:140])
        for p in [x for x in self.pozycje if x.oplacona]:
            platnosc = ""
            for _ in range(12):
                tabela, klucz = ("cases", p.sprawa) if p.rodzaj in ("pakiet", "dokupienie") else ("zamowienia_produktow", p.id)
                w = wiersze(f"SELECT platnosc FROM {tabela} WHERE id = '{lista_sql([klucz])[1:-1]}'")
                platnosc = (w[0] if w else {}).get("platnosc")
                if platnosc in ("zwrocona", "zwrocona_czesciowo"):
                    break
                pauza(10)
            p.zapisz("webhook zwrotu zapisał stan w D1", platnosc in ("zwrocona", "zwrocona_czesciowo"), f"platnosc={platnosc}")
            if p.rodzaj == "abonament":
                a = wiersze(f"SELECT status FROM abonamenty WHERE zamowienie_id = '{lista_sql([p.id])[1:-1]}'")
                p.zapisz("webhook końca subskrypcji zapisał stan w D1", (a[0] if a else {}).get("status") == "zakonczony", f"status={(a[0] if a else {}).get('status')}")

    # ── przebieg ─────────────────────────────────────────────────────────
    def raport(self) -> int:
        self.log("\n== Wynik testu")
        niezaliczone = 0
        for p in self.pozycje:
            if p.pominiete:
                self.log(f"[POMINIĘTY] {p.produkt}: {p.pominiete}")
                continue
            stan = "ZALICZONY" if p.zaliczone else "NIEZALICZONY"
            niezaliczone += not p.zaliczone
            self.log(f"[{stan}] {p.produkt} ({p.kwota_gr / 100:.2f} {p.waluta})")
            for nazwa, ok, szczegol in p.kontrole:
                self.log(f"    {'ok   ' if ok else 'BŁĄD '} {nazwa}{' — ' + szczegol if szczegol else ''}")
        self.log(f"\nPodsumowanie: {len([p for p in self.pozycje if p.zaliczone])} zaliczone, {niezaliczone} niezaliczone, "
                 f"{len([p for p in self.pozycje if p.pominiete])} pominięte")
        return 1 if niezaliczone else 0

    def uruchom(self) -> int:
        self.log("== Kontrola środowiska")
        srodowisko_ok = self.kontrola_srodowiska()
        if self.a.tylko_kontrola:
            return 0 if srodowisko_ok else 1
        if not srodowisko_ok and not self.a.mimo_bledow:
            self.log("Kontrola środowiska niezaliczona; popraw albo uruchom z --mimo-bledow.")
            return 2
        self.log(f"\n== Zamówienia ({len(self.pozycje)} produktów, adres {self.a.email})")
        rodzic = None
        for p in self.pozycje:
            if p.rodzaj == "dokupienie":
                break
            try:
                self.utworz(p)
            except Blad as e:
                p.zapisz("utworzenie zamówienia", False, str(e)[:160])
                continue
            if p.pominiete:
                self.log(f"  {p.produkt}: pominięty ({p.pominiete})")
                continue
            self.log(f"  {p.produkt:<24} {p.kwota_gr / 100:>9.2f} {p.waluta}  {p.link}")
        self.log("\nOtwórz odnośniki i zapłać (karta live). Skrypt czeka na webhook.")
        pierwsze = [p for p in self.pozycje if p.rodzaj != "dokupienie" and not p.pominiete and p.link]
        self.czekaj_na_platnosci(list(pierwsze))
        for p in pierwsze:
            self.sprawdz(p)
            if p.produkt == "pro":
                rodzic = p
        for p in [x for x in self.pozycje if x.rodzaj == "dokupienie"]:
            if not rodzic or not rodzic.oplacona or not rodzic.analiza_ukonczona:
                p.pominiete = "wymaga opłaconego pakietu pro z ukończoną analizą"
                self.log(f"  {p.produkt}: pominięty ({p.pominiete})")
                continue
            try:
                self.utworz(p, rodzic)
            except Blad as e:
                p.zapisz("utworzenie zamówienia", False, str(e)[:160])
                continue
            self.log(f"\n  {p.produkt:<24} {p.kwota_gr / 100:>9.2f} pln  {p.link}")
            self.czekaj_na_platnosci([p])
            self.sprawdz(p)
        if self.a.zwrot:
            self.zwroty()
        else:
            self.log("\nBez --zwrot: płatności nie zostały zwrócone. Abonamenty z testu anuluj ręcznie.")
        return self.raport()


def parser() -> argparse.ArgumentParser:
    a = argparse.ArgumentParser(description="Pełny test e-kancelaria.app prawdziwą płatnością.")
    a.add_argument("--email", help="adres e-mail zamówień testowych (wymagany poza --tryb-sucha i --tylko-kontrola)")
    a.add_argument("--produkty", help="lista oddzielona przecinkami; dostępne: " + ", ".join(WSZYSTKIE))
    a.add_argument("--wszystkie", action="store_true", help="wszystkie produkty")
    a.add_argument("--bez-dokupien", action="store_true", help="bez rozbudowy analizy i dodatków Lex Boost (wymagają ukończonego pakietu pro)")
    a.add_argument("--zwrot", action="store_true", help="na końcu zwróć płatności przez Stripe API i zakończ subskrypcje")
    a.add_argument("--sesja-lexarena", action="store_true", help="dla produktów LexArena przeprowadź sesję (runda, odpowiedź, raport) i pobierz raport PDF")
    a.add_argument("--klucz-api", help="klucz API konta B2B z panelu konta: sprawdza saldo /v1/limity i zleca jedną analizę na kredyty")
    a.add_argument("--ciasteczko-konta", help="wartość ciasteczka ek_session konta testowego: wymagana do zakupu pakietów kredytów B2B")
    a.add_argument("--czekaj", type=int, default=20, help="minuty oczekiwania na płatność i webhook (domyślnie 20)")
    a.add_argument("--czekaj-analiza", type=int, default=40, help="minuty oczekiwania na ukończenie analizy (domyślnie 40)")
    a.add_argument("--odstep", type=int, default=10, help="sekundy między odczytami D1 (domyślnie 10)")
    a.add_argument("--tryb-sucha", action="store_true", help="tylko plan testu, bez sieci")
    a.add_argument("--tylko-kontrola", action="store_true", help="tylko kontrola środowiska, bez zamówień")
    a.add_argument("--mimo-bledow", action="store_true", help="kontynuuj mimo niezaliczonej kontroli środowiska")
    return a


def wybierz_produkty(a) -> list:
    if a.wszystkie:
        return list(WSZYSTKIE)
    lista = [x.strip() for x in (a.produkty or "").split(",") if x.strip()]
    nieznane = [x for x in lista if x not in WSZYSTKIE]
    if nieznane:
        raise Blad("nieznane produkty: " + ", ".join(nieznane))
    return lista


def main(argv=None) -> int:
    a = parser().parse_args(argv)
    try:
        a.lista = wybierz_produkty(a)
        if a.tryb_sucha:
            print("Plan testu (bez sieci):")
            for p in plan_testu(a.lista, not a.bez_dokupien):
                poz = Pozycja(p)
                print(f"  {p:<24} {poz.rodzaj:<11} poczta={','.join(oczekiwana_poczta(poz))} pdf={','.join(oczekiwane_pdf(poz)) or '-'}")
            return 0
        if not a.tylko_kontrola and (not a.lista or not a.email):
            raise Blad("podaj --email oraz --produkty albo --wszystkie")
        return Test(a, wczytaj_env()).uruchom()
    except Blad as e:
        print("BŁĄD:", e, file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
