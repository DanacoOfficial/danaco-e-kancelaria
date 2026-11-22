#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Kolejka dziennych prób o zindeksowanie (Search Console → Sprawdzanie adresu URL → Poproś o zindeksowanie).

API Google nie udostępnia „Poproś o zindeksowanie” dla zwykłych stron, więc skrypt tylko przygotowuje pracę dla człowieka:
bierze adresy z mapy priorytetowej (sitemap/6.xml, kolejność jak w data/priorytet-indeksacji.ts), przez API sprawdza, które nie są
jeszcze w indeksie, dzieli je na dni po 12 (limit interfejsu to kilkanaście próśb dziennie na usługę) i zapisuje:
  kolejka-indeksacji.json   dni i adresy,
  kolejka-indeksacji.md     lista kontrolna do odhaczania,
  gsc-wklej-DD.js           skrypt do wklejenia w konsoli przeglądarki na stronie Search Console, jeden plik na dzień.
Nie omija limitów: skrypt w konsoli zatrzymuje się przy pierwszym komunikacie o przekroczeniu limitu albo przy nieznanym ekranie.

Użycie: kolejka-indeksacji.py [--dziennie 12] [--start RRRR-MM-DD] [--wyjscie KATALOG] [--mapa /sitemap/6.xml]
"""
import argparse
import json
import re
import sys
from datetime import date, timedelta
from pathlib import Path

import gsc_klient as g

SZABLON_JS = r"""// Poproś o zindeksowanie: adresy na dzień __DZIEN__ (__N__ adresów). Wklej w konsoli (F12) na stronie Search Console usługi sc-domain:e-kancelaria.app.
// Skrypt robi to samo co ręczne kliknięcia, z przerwami; kończy pracę przy pierwszym komunikacie o limicie albo przy nieznanym ekranie.
(async () => {
  const ADRESY = __ADRESY__;
  const pauza = (ms) => new Promise((r) => setTimeout(r, ms));
  const losowa = (a, b) => a + Math.random() * (b - a);
  const tekst = (el) => (el.innerText || el.textContent || "").trim().toLowerCase();
  const widoczny = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  const LIMIT = ["quota", "limit", "przekroczon", "too many", "za dużo", "zbyt wiele"];
  const PRZYCISK_PROSBY = ["poproś o zindeksowanie", "request indexing"];
  const PRZYCISK_ZAMKNIJ = ["gotowe", "got it", "ok", "zamknij", "close"];
  const stan = { poprosilem: [], pominiete: [], zatrzymany: null };

  function przyciski() {
    return [...document.querySelectorAll('button, [role="button"], a[role="button"], span[role="button"]')].filter(widoczny);
  }
  function znajdz(frazy) {
    return przyciski().find((b) => frazy.some((f) => tekst(b) === f || tekst(b).startsWith(f)));
  }
  function komunikatLimitu() {
    const okna = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"], [aria-live]')].filter(widoczny);
    return okna.some((o) => LIMIT.some((f) => tekst(o).includes(f)) && (tekst(o).includes("zindeksow") || tekst(o).includes("index")));
  }
  async function czekaj(warunek, maxMs, krokMs = 500) {
    const start = Date.now();
    while (Date.now() - start < maxMs) {
      const w = warunek();
      if (w) return w;
      await pauza(krokMs);
    }
    return null;
  }
  function poleAdresu() {
    const pola = [...document.querySelectorAll("input")].filter(widoczny);
    return pola.find((p) => /url|adres/i.test((p.getAttribute("aria-label") || "") + " " + (p.placeholder || ""))) || null;
  }
  async function wpisz(pole, wartosc) {
    pole.focus();
    pole.select();
    const ustaw = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    ustaw.call(pole, wartosc);
    pole.dispatchEvent(new Event("input", { bubbles: true }));
    await pauza(300);
    for (const typ of ["keydown", "keypress", "keyup"]) {
      pole.dispatchEvent(new KeyboardEvent(typ, { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true }));
    }
  }

  for (const adres of ADRESY) {
    if (stan.zatrzymany) break;
    const pole = poleAdresu();
    if (!pole) { stan.zatrzymany = "nie znaleziono pola adresu URL (zmiana układu strony?)"; break; }
    await wpisz(pole, adres);
    const przycisk = await czekaj(() => znajdz(PRZYCISK_PROSBY) || (komunikatLimitu() ? "limit" : null), 120000);
    if (przycisk === "limit") { stan.zatrzymany = "komunikat o limicie przed prośbą"; break; }
    if (!przycisk) { stan.pominiete.push(adres + " (brak przycisku: adres może być już w indeksie albo test trwa za długo)"); continue; }
    await pauza(losowa(1500, 3000));
    przycisk.click();
    const wynik = await czekaj(() => (komunikatLimitu() ? "limit" : null) || znajdz(PRZYCISK_ZAMKNIJ), 180000);
    if (wynik === "limit") { stan.zatrzymany = "komunikat o przekroczeniu limitu — koniec na dziś"; break; }
    if (!wynik) { stan.zatrzymany = "nieznany ekran po kliknięciu: " + adres; break; }
    wynik.click();
    stan.poprosilem.push(adres);
    console.log("Poproszono o zindeksowanie:", adres, `(${stan.poprosilem.length}/${ADRESY.length})`);
    await pauza(losowa(8000, 15000));
  }
  console.log("Koniec. Poproszono:", stan.poprosilem.length, "Pominięte:", stan.pominiete, "Zatrzymany:", stan.zatrzymany);
  return stan;
})();
"""


def adresy_mapy(mapa):
    kod, xml = g.pobierz(mapa)
    if kod != 200:
        sys.exit(f"BŁĄD: {mapa} → {kod} (mapa priorytetowa nie jest jeszcze wdrożona)")
    return re.findall(r"<loc>([^<]+)</loc>", xml)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dziennie", type=int, default=12)
    ap.add_argument("--start", default=(date.today() + timedelta(days=1)).isoformat())
    ap.add_argument("--wyjscie", default="/danaco-server/danaco-projects/danaco-e-kancelaria/materials/marketing/seo-gsc-20261008")
    ap.add_argument("--mapa", default="/sitemap/6.xml")
    ap.add_argument("--wszystkie", action="store_true", help="także adresy już zaindeksowane (bez filtrowania inspekcją)")
    a = ap.parse_args()
    kat = Path(a.wyjscie)
    kat.mkdir(parents=True, exist_ok=True)

    adresy = adresy_mapy(a.mapa)
    if a.wszystkie:
        do_kolejki, stany = adresy, {}
    else:
        T = g.token()
        wyniki = g.inspekcje(T, adresy)
        stany = {w["u"]: w.get("kategoria") or f"blad_{w.get('blad')}" for w in wyniki}
        do_kolejki = [u for u in adresy if stany.get(u) not in ("zaindeksowana", "noindex")]
    uwagi = [f"{u.replace(g.BAZA, '')}: {stany[u]}" for u in adresy if stany.get(u) == "noindex"]

    start = date.fromisoformat(a.start)
    dni = []
    for i in range(0, len(do_kolejki), a.dziennie):
        dzien = start + timedelta(days=len(dni))
        dni.append({"data": dzien.isoformat(), "adresy": do_kolejki[i:i + a.dziennie]})
    (kat / "kolejka-indeksacji.json").write_text(json.dumps(
        {"wygenerowano": date.today().isoformat(), "mapa": a.mapa, "dziennie": a.dziennie, "adresow_w_mapie": len(adresy), "do_kolejki": len(do_kolejki),
         "stany": stany, "uwagi": uwagi, "dni": dni}, ensure_ascii=False, indent=1))

    md = ["# Kolejka próśb o zindeksowanie (Search Console)\n",
          f"Wygenerowano {date.today()}. Adresów w mapie priorytetowej: {len(adresy)}, do zgłoszenia: {len(do_kolejki)}, po {a.dziennie} dziennie ({len(dni)} dni).\n",
          "Ręcznie: Search Console → pole „Sprawdź dowolny adres URL” → wklej adres → „Poproś o zindeksowanie”. "
          "Albo wklej plik `gsc-wklej-DD.js` danego dnia w konsoli przeglądarki na stronie Search Console. "
          "Przy komunikacie o limicie zatrzymaj się do następnego dnia.\n"]
    if uwagi:
        md.append("Uwaga — Google widzi tu blokadę indeksowania (sprawdź po wdrożeniu): " + "; ".join(uwagi) + "\n")
    for d in dni:
        md.append(f"\n## {d['data']}\n")
        for u in d["adresy"]:
            md.append(f"- [ ] {u}  ({stany.get(u, 'nie sprawdzano')})")
        js = SZABLON_JS.replace("__DZIEN__", d["data"]).replace("__N__", str(len(d["adresy"]))).replace("__ADRESY__", json.dumps(d["adresy"], ensure_ascii=False, indent=2))
        (kat / f"gsc-wklej-{d['data'][8:]}.js").write_text(js)
    (kat / "kolejka-indeksacji.md").write_text("\n".join(md) + "\n")
    print(f"Mapa {a.mapa}: {len(adresy)} adresów, do kolejki {len(do_kolejki)}, dni: {len(dni)}. Zapisano w {kat}")


if __name__ == "__main__":
    sys.exit(main())
