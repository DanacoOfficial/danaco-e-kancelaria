# -*- coding: utf-8 -*-
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Składanie HTML pisma procesowego i raportu analizy w zatwierdzonym układzie (propozycja 4)
oraz zamiana na PDF przez WeasyPrint."""
import html
import pathlib

import naglowek
import rozbior
from tresc import T, bez_sladow, data_slownie, html_blokow, numer_sprawy, tekst
from znak import LITERA_E, LITERA_K, RAMA, sygnet

KATALOG = pathlib.Path(__file__).resolve().parent
SZABLONY = KATALOG / "szablony"
WWW = "https://e-kancelaria.app"
EMAIL = "support@e-kancelaria.app"


def _css(*nazwy):
    return "\n".join((SZABLONY / n).read_text(encoding="utf-8") for n in ("kroje.css", "wspolne.css") + nazwy)


def znak_wodny(rozmiar_mm=112):
    """Sygnet księgi w barwach ok. 5–6 % szarości — tło za tekstem na każdej stronie."""
    akcent, litera = "#F3EFE5", "#EDF1EE"
    return (f'<div class="wodny" aria-hidden="true"><svg viewBox="4 4 56 56" style="width:{rozmiar_mm}mm;height:{rozmiar_mm}mm">'
            f'<path d="{RAMA}" fill="none" stroke="{akcent}" stroke-width="2.2" stroke-linejoin="round"/>'
            f'<path transform="translate(17.00,44.58)" d="{LITERA_E}" fill="{akcent}"/>'
            f'<path transform="translate(29.36,44.58)" d="{LITERA_K}" fill="{litera}"/></svg></div>')


def stopka_tekst(numer):
    nb = lambda t: f'<span style="white-space:nowrap">{t}</span>'
    return f"{nb('Wygenerowano w e-kancelaria.app')} · {nb(WWW)} · {nb('sprawa ' + numer)}"


def naglowek_serwisu(opis, numer):
    """Nagłówek serwisu — ten sam w piśmie i w raporcie: znak, nazwa, opis, kontakt, jedna cienka linia."""
    return (f'<div class="firma"><div class="fz">{sygnet(28, "jasne")}<div><p class="wm">e-kancelaria<i>.app</i></p>'
            f'<p class="fo">{opis} · sprawa {numer}</p></div></div><p class="fk">{EMAIL}<br>{WWW}</p></div>')


def naglowek_dalszy(prawa):
    """Nagłówek stron 2+: sygnet i nazwa serwisu po lewej, oznaczenie (sygnatura, numer) po prawej."""
    return (f'<div class="naglowek"><span class="nz">{sygnet(22, "jasne")} e-kancelaria<i>.app</i></span>'
            f'<span class="mono">{T(prawa)}</span></div>')


def dokument(tytul, css, cialo):
    return (f'<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>{html.escape(tytul)}</title>'
            f"<style>{css}</style></head><body>{znak_wodny()}{cialo}</body></html>")


def numer_dokumentu(sprawa, wynik=None):
    sprawa = sprawa or {}
    chwila = sprawa.get("utworzono") or ((wynik or {}).get("_meta") or {}).get("generatedAt")
    return numer_sprawy(sprawa.get("id") or "brak-id", chwila)


def pismo_html(pismo, sprawa, wynik=None, dane_pisma=None):
    """HTML pisma procesowego. `pismo` to pole wyniku engine; uwagi organizacyjne są pomijane.
    Komparycję uzupełniają `wynik.sprawa` i dane stron od klienta (`dane_pisma`); luki zostają w nawiasach."""
    numer = numer_dokumentu(sprawa, wynik)
    h = naglowek.zbierz(wynik, dane_pisma)
    kompar_txt, petitum = rozbior.podziel_petitum(pismo)
    k = naglowek.zastosuj_do_komparycji(rozbior.komparycja(kompar_txt, pismo), h)
    rola_klienta = h.klient.rola or (k["strony"][0][0] if k["strony"] else "")

    def wyp(t):
        return naglowek.wypelnij_luki(t, h, rola_klienta)

    petitum = wyp(petitum)
    formula, pod, zal_z_podpisu = rozbior.podpis(tekst(pismo.get("podpis_section")))
    pod = [wyp(x) for x in pod]
    zal = [wyp(x) for x in (rozbior.zalaczniki(tekst(pismo.get("zalaczniki"))) or zal_z_podpisu)]
    sad = k["sad"]
    wiersze = [("Miejscowość i data", T(k["miejsce_data"]))]
    for rola, dane in k["strony"]:
        pierwsza, _, reszta = dane.partition("\n")
        wiersze.append((T(rola), f"<b>{T(pierwsza)}</b>" + ("\n" + T(reszta) if reszta else "")))
    if k["wps"]:
        wiersze.append(("Wartość przedmiotu sporu", f"<b>{T(k['wps'])}</b>"))
    tabela = "".join(f"<tr><th>{e}</th><td>{w}</td></tr>" for e, w in wiersze)
    sekcje = "".join(
        f'<section class="sekcja">'
        + (f'<h3 class="sekcja-tytul"><span class="nr">{T(s["nr"])}</span> {T(wyp(s["naglowek"]))}</h3>' if s["naglowek"] else "")
        + html_blokow(wyp(s["tresc"])) + "</section>"
        for s in rozbior.uzasadnienie(tekst(pismo.get("uzasadnienie"))))
    wnioski = wyp(rozbior.wnioski(tekst(pismo.get("wnioski_dowodowe"))))
    cialo = (
        f'<div class="stopka"><span class="sg">sygn. akt {T(k["sygnatura"])}</span><span class="mk">{stopka_tekst(numer)}</span></div>'
        + naglowek_dalszy("sygn. akt " + k["sygnatura"])
        + naglowek_serwisu("Propozycja pisma", numer)
        + '<header class="glowa"><div class="sad">'
        + f'<p class="sad-n">{T(sad[0])}</p>' + "".join(f"<p>{T(x)}</p>" for x in sad[1:])
        + f'</div><div class="syg"><p class="e">Sygnatura akt</p><p class="v">{T(k["sygnatura"])}</p></div></header>'
        + f'<table class="strony">{tabela}</table>'
        + f'<div class="belka"><h1>{T(k["tytul"])}</h1></div>'
        + (f'<p class="podtytul">{T(wyp(" ".join(k["podtytul"])))}</p>' if k["podtytul"] else "")
        + f'<div class="tresc petitum">{html_blokow(petitum)}</div>'
        + (f"<h2>Uzasadnienie</h2>{sekcje}" if sekcje else "")
        + (f'<h2>Wnioski dowodowe</h2><div class="tresc">{html_blokow(wnioski)}</div>' if wnioski else "")
        + f'<div class="podpis"><p>{T(formula)}</p><div class="linia"></div>'
        + "".join(f'<p class="{"pn" if i == 0 else "opis"}">{T(x)}</p>' for i, x in enumerate(pod)) + "</div>"
        + (f'<div class="zalaczniki"><p class="zt">Załączniki</p><ol class="zal">'
           + "".join(f"<li>{T(z)}</li>" for z in zal) + "</ol></div>" if zal else ""))
    return dokument(f'{k["tytul"]} — {numer}', _css("pismo.css"), cialo)


def _wiersz_metryki(e1, w1, e2, w2):
    return f"<tr><th>{e1}</th><td>{w1}</td><th>{e2}</th><td>{w2}</td></tr>"


def _metryka_wlasna(pary):
    """Wiersze metryki z par [etykieta, wartość] (dokumenty inne niż analiza sprawy sądowej, np. LexArena)."""
    pary = [(tekst(p[0]), tekst(p[1])) for p in pary if isinstance(p, (list, tuple)) and len(p) == 2]
    pary = [p for p in pary if p[0] and p[1]]
    wiersze = ""
    for i in range(0, len(pary), 2):
        a, b = pary[i], (pary[i + 1] if i + 1 < len(pary) else ("", ""))
        wiersze += _wiersz_metryki(T(a[0]), T(a[1]), T(b[0]), T(b[1]))
    return wiersze


def raport_html(wynik, sprawa, dane_pisma=None, tytul=None, opis_serwisu=None):
    """HTML pełnego raportu analizy: rekomendacja, ustalenia, karta kontrolna, orzecznictwo, mapa, warstwy.
    Sąd, sygnatura, termin i wartość sporu pochodzą z nagłówka sprawy i danych klienta; luki zostają w nawiasach.
    `tytul` i `opis_serwisu` zmieniają nagłówek dokumentu; wynik z polem `metryka_wlasna` ([[etykieta, wartość], ...])
    zastępuje metrykę sądową (układ i style bez zmian)."""
    numer = numer_dokumentu(sprawa, wynik)
    tytul = tekst(tytul) or "Raport analizy prawnej"
    opis_serwisu = tekst(opis_serwisu) or "Raport analizy prawnej"
    h = naglowek.zbierz(wynik, dane_pisma)
    pismo = wynik.get("pismo") if isinstance(wynik.get("pismo"), dict) else {}
    k = naglowek.zastosuj_do_komparycji(rozbior.komparycja(rozbior.podziel_petitum(pismo)[0], pismo), h) if pismo else None
    akcja = wynik.get("action") if isinstance(wynik.get("action"), dict) else {}
    przedmiot = (tekst(pismo.get("rodzaj")) or tekst(wynik.get("podtytul"))
                 or ("Analiza prawna sprawy" + (f" — {h.rodzaj}" if h.rodzaj else "")))
    if isinstance(wynik.get("metryka_wlasna"), list):
        metryka = _metryka_wlasna(wynik["metryka_wlasna"])
    else:
        if h.sad:
            sad = ", ".join(x for x in (h.sad, h.wydzial) if x)
        else:
            sad = ", ".join(k["sad"][:2]) if k else "[oznaczenie sądu]"
        sygnatura = h.sygnatura or (k["sygnatura"] if k else "[sygnatura akt]")
        wps = h.wps or (k["wps"] if k else "")
        metryka = (_wiersz_metryki("Sąd", T(sad), "Sygnatura", f'<span class="mono">{T(sygnatura)}</span>')
                   + _wiersz_metryki("Data analizy", T(data_slownie(((wynik.get("_meta") or {}).get("generatedAt"))) or "[data]"),
                                     "Termin", f"<b>{T(naglowek.termin(wynik, h) or '[termin]')}</b>"))
        if wps:
            metryka += _wiersz_metryki("Wartość sporu", T(wps), "Numer sprawy", numer)
    czesci = [f'<table class="metryka">{metryka}</table>']
    if akcja.get("title") or akcja.get("description"):
        czesci.append(f'<div class="rekom"><p class="tab">Rekomendacja</p><p class="rt">{T(tekst(akcja.get("title")))}</p>'
                      f'<div class="tresc">{html_blokow(tekst(akcja.get("description")))}</div></div>')
    ust = [f for f in wynik.get("findings") or [] if isinstance(f, dict)]
    if ust:
        czesci.append('<h2>Ustalenia</h2><table class="ust"><tr class="gl"><th>Nr</th><th>Ustalenie</th><th>Podstawa</th></tr>'
                      + "".join(f'<tr><td class="nr">{T(tekst(f.get("number")))}</td><td>{html_blokow(bez_sladow(tekst(f.get("description"))))}</td>'
                                f'<td class="po">{T(tekst(f.get("legalBasis")))}'
                                + (f"<br>{T(tekst(f.get('ruling')))}" if tekst(f.get("ruling")) else "") + "</td></tr>" for f in ust)
                      + "</table>")
    karta = [x for x in wynik.get("karta_kontrolna") or [] if isinstance(x, dict)]
    if karta:
        czesci.append('<h2>Karta kontrolna</h2><table class="karta"><tr class="gl"><th>Czynność</th><th>Podstawa</th><th>Termin</th><th>Status</th></tr>'
                      + "".join(f'<tr><td>{T(tekst(x.get("czynnosc")))}</td><td>{T(tekst(x.get("podstawa")))}</td>'
                                f'<td class="tm">{T(data_slownie(x.get("termin")) or "—")}</td><td class="st">{T(tekst(x.get("status")))}</td></tr>'
                                for x in karta) + "</table>")
    orz = [x for x in wynik.get("rulings") or [] if isinstance(x, dict)]
    if orz:
        czesci.append('<h2>Orzecznictwo</h2><table class="orz"><tr class="gl"><th>Sygnatura</th><th>Sąd i data</th><th>Znaczenie dla sprawy</th></tr>'
                      + "".join(f'<tr><td class="sy">{T(tekst(x.get("signature")))}</td>'
                                f'<td>{T(tekst(x.get("court")))}<br>{T(data_slownie(x.get("date")) or tekst(x.get("date")))}</td>'
                                f'<td>{T(bez_sladow(tekst(x.get("relevance"))))}</td></tr>' for x in orz) + "</table>")
    mapa = [s for s in ((wynik.get("mapa_sprawy") or {}).get("sekcje") or []) if isinstance(s, dict) and s.get("pozycje")]
    if mapa:
        czesci.append("<h2>Mapa sprawy</h2>" + "".join(
            f'<h3>{T(tekst(s.get("tytul")))}</h3><ul class="lista">' + "".join(f"<li>{T(tekst(p))}</li>" for p in s["pozycje"]) + "</ul>"
            for s in mapa))
    for w in wynik.get("layers") or []:
        if isinstance(w, dict) and w.get("items"):
            czesci.append(f'<h2>{T(tekst(w.get("name")))}</h2><div class="tresc">'
                          + "".join(f"<p>{T(bez_sladow(tekst(i)))}</p>" for i in w["items"]) + "</div>")
    if tekst(wynik.get("raw")) and len(czesci) == 1:
        czesci.append(f'<h2>Analiza</h2><div class="tresc">{html_blokow(tekst(wynik.get("raw")))}</div>')
    cialo = (f'<div class="stopka-r"><span>{stopka_tekst(numer)}</span></div>'
             + naglowek_dalszy(numer)
             + naglowek_serwisu(opis_serwisu, numer)
             + f'<div class="belka"><h1>{T(tytul)}</h1></div>'
             + f'<p class="podtytul">{T(przedmiot)}</p>' + "".join(czesci))
    return dokument(f"{tytul} — {numer}", _css("raport.css"), cialo)


def pdf(dokument_html):
    """HTML → bajty PDF. Import leniwy: testy rozbioru nie potrzebują WeasyPrint."""
    from weasyprint import HTML
    return HTML(string=dokument_html, base_url=str(SZABLONY) + "/").write_pdf()
