# -*- coding: utf-8 -*-
"""Silnik korelacji krzyżowej faktów (P1) — 4-krokowy cross-fact.

Wejście (od agenta akta, BLOK B modułu dekompozycja):
  pinpointy[]     — twierdzenia przeciwnika 1:1: {id?, podmiot, twierdzenie,
                    przedmiot?, wartosc?, data?, dokument, strona?, akapit?, status?}
                    status ∈ {sporne, bezsporne, przyznane}
  chronologia[]   — oś czasu W1: {data, zdarzenie, przedmiot?, dokument?}
  mapa_dowodowa[] — dowody W2: {dowod_id?, opis, przedmiot?, podmiot?, wartosc?, data?,
                    wspiera?, dokument, strona?, akapit?}  wspiera ∈ {przeciwnik, my, neutralny}

Wyjście:
  hipotezy_niewiarygodnosci[] — falsyfikowalne hipotezy + dowody pinpoint + siła
  sprzecznosci[]              — wykryte kandydatury sprzeczności (3 typy)
  bramka                      — progi P2 (≥3 sprzeczności, ≥2 dowody/hipoteza, falsyfikowalność)

Zasada metodyczna: silnik STRUKTURYZUJE i WALIDUJE korelacje (egzekwuje progi),
nie zastępuje oceny prawnej. Domniemanie: brak sprzeczności (FALSE), póki dane nie wykażą.
Podstawa: art. 233 §1 KPC (swobodna ocena — sprzeczność wewnętrzna jako argument
przeciw wiarygodności), R3 PINPOINT-ADWERSARYJNY (każdy dowód = dokument/strona/akapit).
"""
from __future__ import annotations

import re

_STATUS = ("sporne", "bezsporne", "przyznane")
_WSPIERA = ("przeciwnik", "my", "neutralny")
# Wagi klas sprzeczności do oceny siły (KROK 4).
_WAGA_KLASY = {"teza_vs_dowod": 3, "wewnatrzdokumentowa": 3,
               "miedzydokumentowa": 2, "chronologiczna": 2}


def _norm(x) -> str:
    """Normalizacja klucza porównania: lower, bez nadmiarowych spacji/interpunkcji."""
    if x is None:
        return ""
    s = re.sub(r"\s+", " ", str(x).strip().lower())
    return s.strip(" .,;:—-")


def _pinpoint(d: dict) -> str:
    """Pinpoint R3: dokument:strona:akapit (string czytelny) albo '' gdy brak."""
    dok = (d.get("dokument") or "").strip()
    if not dok:
        return ""
    czesci = [dok]
    if d.get("strona") not in (None, ""):
        czesci.append(f"s.{d.get('strona')}")
    if d.get("akapit") not in (None, ""):
        czesci.append(f"akap.{d.get('akapit')}")
    return ":".join(czesci)


def _ma_pinpoint(d: dict) -> bool:
    return bool((d.get("dokument") or "").strip())


def _etykieta(d: dict) -> str:
    t = (d.get("twierdzenie") or d.get("opis") or "").strip()
    return (t[:120] + "…") if len(t) > 121 else t


def silnik(pinpointy=None, chronologia=None, mapa_dowodowa=None,
           rygor: str = "rygor") -> dict:
    """4-krokowy silnik hipotezy obalającej wiarygodność. Zwraca strukturę dict
    (kopertę nakłada warstwa narzędzia). Nie podnosi wyjątków na pustym/niepełnym
    wejściu — wówczas bramka 2 = POMINIĘTA (brak danych ≠ PASS)."""
    pinpointy = [p for p in (pinpointy or []) if isinstance(p, dict)]
    chronologia = [c for c in (chronologia or []) if isinstance(c, dict)]
    mapa = [m for m in (mapa_dowodowa or []) if isinstance(m, dict)]

    # nadaj id tam, gdzie brak
    for i, p in enumerate(pinpointy):
        p.setdefault("id", f"P{i + 1}")
    for i, m in enumerate(mapa):
        m.setdefault("dowod_id", f"D{i + 1}")

    sprzecznosci: list[dict] = []
    _licznik = [0]

    def _dodaj(typ, podmiot, przedmiot, a, b, opis):
        _licznik[0] += 1
        sprzecznosci.append({
            "id": f"S{_licznik[0]}", "typ": typ, "podmiot": podmiot,
            "przedmiot": przedmiot, "a": a, "b": b, "opis": opis,
        })

    # ── KROK 1 — KORELACJA: wykryj 3 typy sprzeczności ──────────────────────
    # (a) wewnątrz/między-dokumentowa: ten sam podmiot + przedmiot, różna wartość/data
    for i in range(len(pinpointy)):
        for j in range(i + 1, len(pinpointy)):
            pi, pj = pinpointy[i], pinpointy[j]
            if _norm(pi.get("podmiot")) != _norm(pj.get("podmiot")):
                continue
            przedmiot_i = _norm(pi.get("przedmiot")) or _norm(pi.get("twierdzenie"))
            przedmiot_j = _norm(pj.get("przedmiot")) or _norm(pj.get("twierdzenie"))
            # ten sam przedmiot rozpoznajemy po jawnym polu `przedmiot`
            if not _norm(pi.get("przedmiot")) or _norm(pi.get("przedmiot")) != _norm(pj.get("przedmiot")):
                continue
            roznica = []
            if _norm(pi.get("wartosc")) and _norm(pi.get("wartosc")) != _norm(pj.get("wartosc")):
                roznica.append(f"wartość: «{pi.get('wartosc')}» vs «{pj.get('wartosc')}»")
            if _norm(pi.get("data")) and _norm(pi.get("data")) != _norm(pj.get("data")):
                roznica.append(f"data: {pi.get('data')} vs {pj.get('data')}")
            if not roznica:
                continue
            typ = ("wewnatrzdokumentowa"
                   if _norm(pi.get("dokument")) and _norm(pi.get("dokument")) == _norm(pj.get("dokument"))
                   else "miedzydokumentowa")
            _dodaj(typ, pi.get("podmiot"), pi.get("przedmiot"), pi, pj,
                   f"Ten sam podmiot, ten sam przedmiot «{pi.get('przedmiot')}», "
                   + " ; ".join(roznica) + ".")

    # (b) chronologiczna: pinpoint o przedmiocie obecnym w chronologii z inną datą
    chron_idx: dict[str, list] = {}
    for c in chronologia:
        klucz = _norm(c.get("przedmiot")) or _norm(c.get("zdarzenie"))
        if klucz:
            chron_idx.setdefault(klucz, []).append(c)
    for p in pinpointy:
        if not _norm(p.get("data")):
            continue
        klucz = _norm(p.get("przedmiot"))
        for c in chron_idx.get(klucz, []):
            if _norm(c.get("data")) and _norm(c.get("data")) != _norm(p.get("data")):
                _dodaj("chronologiczna", p.get("podmiot"), p.get("przedmiot"), p, c,
                       f"Twierdzenie datuje «{p.get('przedmiot')}» na {p.get('data')}, "
                       f"lecz oś czasu (W1) wskazuje {c.get('data')} "
                       f"({c.get('zdarzenie', c.get('dokument', 'oś W1'))}).")

    # (c) teza_vs_dowod: pinpoint sprzeczny z dowodem (dokument przeciwnika/neutralny)
    for p in pinpointy:
        for d in mapa:
            if _norm(d.get("wspiera")) == "my":
                continue  # nasz dowód — to nie samoobalenie przeciwnika
            zgodny_podmiot = (not _norm(d.get("podmiot"))) or _norm(d.get("podmiot")) == _norm(p.get("podmiot"))
            zgodny_przedmiot = _norm(p.get("przedmiot")) and _norm(p.get("przedmiot")) == _norm(d.get("przedmiot"))
            if not (zgodny_podmiot and zgodny_przedmiot):
                continue
            roznica = []
            if _norm(d.get("wartosc")) and _norm(p.get("wartosc")) and _norm(d.get("wartosc")) != _norm(p.get("wartosc")):
                roznica.append(f"wartość dowodu «{d.get('wartosc')}» ≠ twierdzenie «{p.get('wartosc')}»")
            if _norm(d.get("data")) and _norm(p.get("data")) and _norm(d.get("data")) != _norm(p.get("data")):
                roznica.append(f"data dowodu {d.get('data')} ≠ twierdzenie {p.get('data')}")
            if not roznica:
                continue
            _dodaj("teza_vs_dowod", p.get("podmiot"), p.get("przedmiot"), p, d,
                   f"Twierdzenie przeciwnika «{p.get('przedmiot')}» przeczy dowodowi "
                   f"{d.get('dowod_id')} ({_pinpoint(d) or 'bez pinpointu'}; "
                   f"wspiera={d.get('wspiera', '—')}): " + " ; ".join(roznica) + ".")

    # ── KROK 2 — WZORZEC: grupuj per podmiot, wykryj systemowość ─────────────
    wg_podmiotu: dict[str, list] = {}
    for s in sprzecznosci:
        wg_podmiotu.setdefault(_norm(s.get("podmiot")) or "(brak podmiotu)", []).append(s)

    hipotezy: list[dict] = []
    h_licznik = 0
    for podmiot_klucz, lista in wg_podmiotu.items():
        systemowy = len(lista) >= 2  # ≥2 sprzeczności tego samego podmiotu = wzorzec
        if not systemowy:
            continue
        klasy = {}
        for s in lista:
            klasy[s["typ"]] = klasy.get(s["typ"], 0) + 1
        klasa_dom = max(klasy, key=klasy.get)
        podmiot_etyk = lista[0].get("podmiot") or "strona przeciwna"

        # ── KROK 3 — HIPOTEZA (1 wzorzec = 1 hipoteza) ──────────────────────
        h_licznik += 1
        # ── KROK 4 — DOWODZENIE: zbierz dowody z pinpointem (dedup po pinpoincie) ─
        # Ten sam dokument:strona:akapit = JEDEN dowód, choćby wystąpił w wielu
        # sprzecznościach — agregujemy źródła, nie zliczamy podwójnie (próg ≥2 ma sens).
        dowody_map: dict[str, dict] = {}
        bez_pinpointu = 0
        for s in lista:
            for ogniwo in (s["a"], s["b"]):
                if _ma_pinpoint(ogniwo):
                    pp = _pinpoint(ogniwo)
                    wpis = dowody_map.setdefault(
                        pp, {"pinpoint": pp, "tresc": _etykieta(ogniwo),
                             "zrodla_sprzecznosci": []})
                    if s["id"] not in wpis["zrodla_sprzecznosci"]:
                        wpis["zrodla_sprzecznosci"].append(s["id"])
                else:
                    bez_pinpointu += 1
        dowody = list(dowody_map.values())
        # siła = liczba sprzeczności × średnia waga klas
        waga = sum(_WAGA_KLASY.get(s["typ"], 1) for s in lista)
        if len(lista) >= 3 and waga >= 8:
            sila = "druzgocaca"
        elif len(lista) >= 2 and waga >= 4:
            sila = "kluczowa"
        else:
            sila = "prosta"

        teza = (f"Strona [{podmiot_etyk}] przedstawia wzajemnie sprzeczne "
                f"oświadczenia/dokumenty co do tych samych okoliczności "
                f"({len(lista)} sprzeczności, klasa dominująca: {klasa_dom}); "
                f"sprzeczności te podważają wiarygodność jej twierdzeń (art. 233 §1 KPC).")
        warunek_obalenia = ("Hipoteza upada, jeśli sprzeczności dotyczą RÓŻNYCH przedmiotów/"
                            "zdarzeń (nie jednego), wynikają z oczywistej omyłki pisarskiej "
                            "sprostowanej w aktach, albo zostały usunięte uzupełnieniem strony.")
        hip = {
            "id": f"H{h_licznik}", "podmiot": podmiot_etyk,
            "teza": teza, "klasa": klasa_dom, "wzorzec": [s["id"] for s in lista],
            "warunek_obalenia": warunek_obalenia,  # falsyfikowalność (obligatoryjna)
            "dowody": dowody, "sila": sila,
        }
        if len(dowody) < 2:
            hip["wniosek_dowodowy"] = (
                "Brak ≥2 dowodów z pinpointem — zażądać przedłożenia dokumentów źródłowych "
                "na okoliczność wskazanych rozbieżności (art. 248 §1 KPC) lub wezwać stronę "
                "do złożenia wyjaśnień (art. 3, 232 KPC).")
        if bez_pinpointu:
            hip["uwaga_R3"] = f"{bez_pinpointu} ogniw bez pinpointu — uzupełnić przed użyciem w zarzucie."
        hipotezy.append(hip)

    # ── BRAMKA: progi P2 (≥3 sprzeczności · ≥2 dowody/hipoteza · falsyfikowalność) ─
    n_sprz = len(sprzecznosci)
    progi = {
        "min_sprzecznosci": 3, "sprzecznosci": n_sprz,
        "min_dowody_na_hipoteze": 2,
        "hipotezy_z_falsyfikowalnoscia": sum(1 for h in hipotezy if h.get("warunek_obalenia")),
        "hipotezy": len(hipotezy),
    }
    if not pinpointy:
        bramka_2 = {"status": "POMINIĘTA", "powod": "brak pinpointów na wejściu — brak danych do korelacji (POMINIĘTA ≠ PASS)"}
    elif n_sprz >= 3 and any(len(h["dowody"]) >= 2 for h in hipotezy):
        bramka_2 = {"status": "PASS", "powod": f"{n_sprz} sprzeczności, ≥1 hipoteza z ≥2 dowodami pinpoint"}
    else:
        bramka_2 = {"status": "FAIL", "powod": f"progi niespełnione: {n_sprz}/3 sprzeczności; "
                    "hipotezy z ≥2 dowodami: " + str(sum(1 for h in hipotezy if len(h["dowody"]) >= 2))}
    bramka_7 = ({"status": "PASS", "powod": "każda hipoteza ma warunek obalenia (falsyfikowalność) i 1 wzorzec"}
                if hipotezy and all(h.get("warunek_obalenia") and h.get("wzorzec") for h in hipotezy)
                else {"status": "POMINIĘTA", "powod": "brak hipotez do oceny spójności"})

    return {
        "narzedzie": "korelacje_silnik", "wersja": "1.0", "rygor": rygor,
        "wejscie": {"pinpointy": len(pinpointy), "chronologia": len(chronologia),
                    "mapa_dowodowa": len(mapa)},
        "sprzecznosci": sprzecznosci,
        "hipotezy_niewiarygodnosci": hipotezy,
        "bramka": {"bramka_2": bramka_2, "bramka_7": bramka_7, "progi": progi},
        "diagnostyka": {
            "klasy_sprzecznosci": {t: sum(1 for s in sprzecznosci if s["typ"] == t)
                                   for t in sorted({s["typ"] for s in sprzecznosci})},
            "podmioty_z_wzorcem": [h["podmiot"] for h in hipotezy],
        },
        "zasada": "1 wzorzec = 1 hipoteza; falsyfikowalność obligatoryjna; R3 pinpoint na każdym dowodzie; "
                  "wynik RO — zapis do vault realizuje agent (sprawa_zapisz).",
    }
