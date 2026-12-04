#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Dopisuje do webhooka Stripe e-kancelarii zdarzenia potrzebne abonamentom (faktury i subskrypcje).

Bez --wykonaj skrypt tylko pokazuje, czego brakuje (odczyt GET). Z --wykonaj zmienia listę zdarzeń punktu
końcowego https://e-kancelaria.app/api/stripe/webhook w Stripe live: dopisuje brakujące, niczego nie usuwa.
Wykonuje go koordynator wdrożenia po wydaniu Workera, zanim ktokolwiek kupi abonament.

  python3 tools/e-kancelaria/skrypty/stripe-dodaj-zdarzenia-webhooka.py              podgląd
  python3 tools/e-kancelaria/skrypty/stripe-dodaj-zdarzenia-webhooka.py --wykonaj    zmiana w Stripe live

Klucz Stripe z /etc/danaco/secrets/e-kancelaria-app/ekancelaria.env (czytany przez sudo, nigdzie nie wypisywany).
"""
import argparse
import json
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request

ENV_PLIK = "/etc/danaco/secrets/e-kancelaria-app/ekancelaria.env"
ADRES_PUNKTU = "https://e-kancelaria.app/api/stripe/webhook"
POTRZEBNE = [
    "checkout.session.completed", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed",
    "checkout.session.expired", "charge.refunded", "charge.dispute.created", "charge.dispute.closed",
    "invoice.paid", "invoice.payment_failed", "customer.subscription.updated", "customer.subscription.deleted",
]


def klucz_stripe() -> str:
    try:
        with open(ENV_PLIK, encoding="utf-8") as f:
            tresc = f.read()
    except PermissionError:
        p = subprocess.run(["sudo", "-n", "/usr/bin/python3", "-c", "import sys; sys.stdout.write(open(sys.argv[1], encoding='utf-8').read())", ENV_PLIK],
                           capture_output=True, text=True)
        if p.returncode != 0:
            raise SystemExit("brak dostępu do " + ENV_PLIK)
        tresc = p.stdout
    for linia in tresc.splitlines():
        if linia.startswith("STRIPE_SECRET_KEY="):
            return linia.split("=", 1)[1].strip().strip('"').strip("'")
    raise SystemExit("brak STRIPE_SECRET_KEY")


def stripe(klucz: str, sciezka: str, metoda: str = "GET", dane=None):
    cialo = urllib.parse.urlencode(dane, doseq=True).encode() if dane is not None else None
    zadanie = urllib.request.Request("https://api.stripe.com/v1/" + sciezka, data=cialo, method=metoda,
                                     headers={"Authorization": "Bearer " + klucz})
    try:
        with urllib.request.urlopen(zadanie, timeout=30) as o:
            return json.loads(o.read())
    except urllib.error.HTTPError as e:
        raise SystemExit(f"Stripe {metoda} {sciezka}: {e.code} {e.read()[:200]!r}")


def brakujace(aktualne: list) -> list:
    """Zdarzenia z listy POTRZEBNE, których punkt końcowy jeszcze nie subskrybuje ('*' oznacza wszystkie)."""
    return [] if "*" in aktualne else [z for z in POTRZEBNE if z not in aktualne]


def main(argv=None) -> int:
    a = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    a.add_argument("--wykonaj", action="store_true", help="zmień punkt końcowy w Stripe live (domyślnie tylko podgląd)")
    opcje = a.parse_args(argv)
    klucz = klucz_stripe()
    punkty = [p for p in stripe(klucz, "webhook_endpoints?limit=100")["data"] if p.get("url") == ADRES_PUNKTU]
    if len(punkty) != 1:
        print(f"BŁĄD: oczekiwano jednego punktu {ADRES_PUNKTU}, znaleziono {len(punkty)}", file=sys.stderr)
        return 2
    punkt = punkty[0]
    brak = brakujace(punkt.get("enabled_events", []))
    print(f"Punkt {punkt['id']} ({punkt.get('status')}): zdarzeń {len(punkt.get('enabled_events', []))}, do dopisania {len(brak)}")
    for z in brak:
        print("  +", z)
    if not brak:
        print("Nic do zrobienia.")
        return 0
    if not opcje.wykonaj:
        print("Podgląd. Zmiana: --wykonaj")
        return 0
    wszystkie = list(dict.fromkeys(punkt["enabled_events"] + brak))
    stripe(klucz, f"webhook_endpoints/{punkt['id']}", "POST", {"enabled_events[]": wszystkie})
    po = stripe(klucz, f"webhook_endpoints/{punkt['id']}")
    pozostale = brakujace(po.get("enabled_events", []))
    print("Zmieniono." if not pozostale else "BŁĄD: nadal brakuje: " + ", ".join(pozostale))
    return 0 if not pozostale else 1


if __name__ == "__main__":
    sys.exit(main())
