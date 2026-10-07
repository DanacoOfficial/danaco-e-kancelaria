#!/usr/bin/env python3
"""
DanacoMowa — plan przesłuchań, mowa końcowa i memorandum „na salę" (F5).

Moduł aktywowany na etapie postępowania dowodowego i końcowego (etap `sad` w
pipeline 7-etapowym case→delta):
- Plan przesłuchań świadków/stron (cele, pytania, wnioski o uznanie za niewiarygodne)
- Mowa końcowa (struktura: ramy + dowody + zarzuty + petitum)
- Anti-cross — przygotowanie własnego świadka na pytania krzyżowe przeciwnika
- Bank ripost na przewidywaną linię przeciwnika
- Memorandum „na salę" (F5) — scala wszystko powyższe w jeden dokument roboczy

POŁĄCZENIE Z ORCHESTRATOREM I ARTEFAKTEM „MEMORANDUM" (kluczowe): moduł nie
jest wołany bezpośrednio z orkiestratora ani z żadnego CLI produkcyjnego.
Jedyna żywa ścieżka to narzędzie serwera MCP `studio_memorandum_rozprawa`
(`danaco_server/tools/studio.py`), realizujące preset skrzynki HUB `wokanda`
(zob. `danaco_most/SKRZYNKA.md`), które woła wprost
`danaco_mowa.mowa.memorandum_na_sale(...)`. To właśnie `memorandum_na_sale`
— nie `generuj_mowe_koncowa` z osobna — jest funkcją produkującą artefakt
„Memorandum / dossier na rozprawę" opisany w
`danaco_studio/specyfikacje/SPEC_memorandum.md`; pozostałe funkcje modułu są
budulcem, który `memorandum_na_sale` składa w jeden dokument. Model
wykonujący etap `sad` powinien wołać `studio_memorandum_rozprawa` z pełnym
kompletem argumentów (rezim, rola_strony, teza_glowna, zarzuty_glowne,
dowody_kluczowe, petitum, opcjonalnie swiadkowie/linia_przeciwnika/
sila_zarzutow) — nie składać wyniku ręcznie z osobnych generatorów.

API (funkcja produkcyjna wytłuszczona):
    from danaco_mowa.mowa import (
        generuj_plan_przesluchan,
        generuj_mowe_koncowa,
        generuj_anti_cross,
        oblicz_punkty_kluczowe_swiadka,
        bank_ripost,
        memorandum_na_sale,      # <- wołane przez studio_memorandum_rozprawa
    )

Uwaga o CLI poniżej (`cli()`/`if __name__ == '__main__'`): jest ARCHIWALNE —
odwołuje się do nieistniejącego już `DanacoBrief` i woła `generuj_mowe_koncowa`
z niewłaściwymi nazwami argumentów (`cel_procesowy`/`subsumpcje` zamiast
realnych `teza_glowna`/`zarzuty_glowne`/`dowody_kluczowe`/`petitum`) — nie
jest dziś wołane przez żaden żywy serwer i w obecnej postaci zakończyłoby się
błędem `TypeError`. Nie traktuj go jako wzorca wywołania.
"""
from __future__ import annotations

from datetime import datetime
from pathlib import Path
from typing import Optional

MOWA_ROOT = Path(__file__).parent


class MowaError(RuntimeError):
    pass


# ─── Plan przesłuchań ────────────────────────────────────────────────────────

CELE_PRZESLUCHANIA = {
    'POTWIERDZENIE_FAKTU': 'Świadek potwierdza fakt sporny lub kluczowy',
    'PODWAZENIE_WIARYGODNOSCI': 'Świadek przeciwnika — pytania mające ujawnić niespójność',
    'WPROWADZENIE_DOWODU': 'Świadek wprowadza dokument lub okoliczność',
    'WYJASNIENIE_KONTEKSTU': 'Świadek tłumaczy kontekst zdarzenia (rzadko decydujący)',
    'CHARAKTER_STRONY': 'Świadek charakteryzuje stronę (lojalność, dobre obyczaje)',
}


def generuj_plan_przesluchan(
    swiadkowie: list,
    rola_strony: str = 'powod',
) -> list[dict]:
    """
    Generuje plan przesłuchań na podstawie listy świadków.

    Args:
        swiadkowie: lista dict z polami:
            - imie_nazwisko: str
            - powolany_przez: 'powod' | 'pozwany' | 'sad'
            - cel: jeden z CELE_PRZESLUCHANIA
            - fakty_kluczowe: list[str] — co świadek wie
            - punkty_atakujace: list[str] — co podważyć (gdy obcy świadek)
        rola_strony: rola operatora ('powod' | 'pozwany' | 'oskarzyciel' | 'oskarzony')

    Returns:
        Lista dict z planem dla każdego świadka.
    """
    plan = []

    for sw in swiadkowie:
        imie = sw.get('imie_nazwisko', 'NN')
        powolany = sw.get('powolany_przez', '').lower()
        cel = sw.get('cel', 'POTWIERDZENIE_FAKTU')
        fakty = sw.get('fakty_kluczowe', [])
        ataki = sw.get('punkty_atakujace', [])

        wlasny_swiadek = powolany == rola_strony.lower()

        if wlasny_swiadek:
            # Pytania prowadzące własnego świadka — chronologiczne, otwarte
            pytania = [
                f"Proszę powiedzieć, co Pan/Pani wie o {f}?" for f in fakty[:5]
            ]
            wnioski = ['Zeznania spójne z wersją strony — wzmocnić w mowie końcowej']
        else:
            # Świadek przeciwnika — pytania kontrolne, krzyżowe
            pytania = [
                f"Czy potwierdza Pan/Pani że {a}?" for a in ataki[:3]
            ]
            pytania += [
                f"Skąd Pan/Pani wie o {f}? Czy widział(a) Pan/Pani to bezpośrednio?"
                for f in fakty[:2]
            ]
            wnioski = [
                'Po przesłuchaniu — wniosek o uznanie zeznań za niewiarygodne, '
                'jeśli wystąpią sprzeczności (do wykorzystania w mowie końcowej).'
            ]

        plan.append({
            'swiadek': imie,
            'powolany_przez': powolany,
            'wlasny': wlasny_swiadek,
            'cel': cel,
            'cel_opis': CELE_PRZESLUCHANIA.get(cel, '?'),
            'pytania_planowane': pytania,
            'wnioski_proceduralne': wnioski,
            'kluczowe_kotwice': fakty,
            'punkty_atakujace': ataki if not wlasny_swiadek else [],
        })

    return plan


# ─── Mowa końcowa ────────────────────────────────────────────────────────────

def generuj_mowe_koncowa(
    rezim: str,
    rola_strony: str,
    teza_glowna: str,
    zarzuty_glowne: list,
    dowody_kluczowe: list,
    petitum: list,
    sila_zarzutow: Optional[dict] = None,
) -> dict:
    """
    Generuje strukturę mowy końcowej.

    Mowa końcowa ma standardową strukturę:
    1. RAMA — krótkie wprowadzenie (1-2 minuty)
    2. STAN FAKTYCZNY — kluczowe ustalenia z postępowania dowodowego
    3. SUBSUMPCJA — zastosowanie norm do faktów
    4. ROZPRAWA Z PRZECIWNIKIEM — odpowiedź na argumenty drugiej strony
    5. KONKLUZJA — petitum + ostatni akord

    Args:
        rezim: cywilny/karny/administracyjny
        rola_strony: powod/pozwany/oskarzyciel/oskarzony
        teza_glowna: jednodaniowe streszczenie pozycji procesowej
        zarzuty_glowne: lista zarzutów z DanacoSubsumpcja
        dowody_kluczowe: lista dowodów (z doc_id)
        petitum: żądania końcowe
        sila_zarzutow: opcjonalnie dict z oblicz_sile_zarzutu — do priorytetyzacji

    Returns:
        dict ze strukturą mowy.
    """
    rezim = rezim.lower()
    rola = rola_strony.lower()

    # Rama wprowadzająca
    rama = {
        'sekcja': 'I. Rama wprowadzająca',
        'czas_szacowany': '1-2 minuty',
        'tresc': (
            f'Wysoki Sądzie. {teza_glowna} Materiał dowodowy zgromadzony w sprawie '
            f'jednoznacznie wskazuje na zasadność stanowiska {rola}.'
        ),
    }

    # Stan faktyczny
    stan_fakt = {
        'sekcja': 'II. Stan faktyczny — kluczowe ustalenia',
        'czas_szacowany': '5-10 minut',
        'tresc': 'Zgromadzony materiał dowodowy pozwala na ustalenie następujących faktów:',
        'punkty': [
            f'Z dokumentu {d.get("doc_id", "?")} wynika, że {d.get("fakt", "?")}'
            for d in (dowody_kluczowe or [])
            if isinstance(d, dict)
        ],
    }

    # Subsumpcja — priorytetyzuj zarzuty według siły
    if sila_zarzutow and isinstance(sila_zarzutow, dict):
        # sila_zarzutow: {indeks_zarzutu: {sila, ...}}
        zarzuty_posortowane = sorted(
            enumerate(zarzuty_glowne or []),
            key=lambda iz: -sila_zarzutow.get(iz[0], {}).get('sila', 0),
        )
    else:
        zarzuty_posortowane = list(enumerate(zarzuty_glowne or []))

    subsumpcja = {
        'sekcja': 'III. Subsumpcja prawna',
        'czas_szacowany': '8-15 minut',
        'tresc': 'Ustalony stan faktyczny pozwala na pełną subsumpcję pod normy prawne:',
        'zarzuty_w_kolejnosci': [
            {
                'kolejnosc': i + 1,
                'norma': z.get('norma_prawna', '?') if isinstance(z, dict) else str(z),
                'argumentacja': z.get('argumentacja', '?') if isinstance(z, dict) else '',
            }
            for i, (_, z) in enumerate(zarzuty_posortowane)
        ],
    }

    # Rozprawa z przeciwnikiem
    rozprawa = {
        'sekcja': 'IV. Rozprawa z argumentami przeciwnika',
        'czas_szacowany': '5-10 minut',
        'tresc': (
            'Argumenty strony przeciwnej nie znajdują oparcia w materiale dowodowym '
            'ani w obowiązujących przepisach. Wskazać należy w szczególności:'
        ),
        'punkty': [
            'Punkty rozprawy z przeciwnikiem — operator dopisuje na podstawie '
            'odpowiedzi pozwanego/zarzutów obrony.',
        ],
    }

    # Konkluzja
    if rezim == 'karny' and rola == 'oskarzony':
        konkluzja_tresc = (
            'Mając na uwadze powyższe, wnoszę o uniewinnienie / umorzenie / zmianę kwalifikacji.'
        )
    elif rezim == 'cywilny' and rola == 'powod':
        konkluzja_tresc = 'Wnoszę o zasądzenie powództwa w całości oraz kosztów postępowania.'
    elif rezim == 'cywilny' and rola == 'pozwany':
        konkluzja_tresc = 'Wnoszę o oddalenie powództwa w całości oraz zasądzenie kosztów.'
    else:
        konkluzja_tresc = 'Wnoszę zgodnie z petitum pisma procesowego.'

    konkluzja = {
        'sekcja': 'V. Konkluzja',
        'czas_szacowany': '2-3 minuty',
        'tresc': konkluzja_tresc,
        'petitum': petitum or [],
    }

    return {
        'rezim': rezim,
        'rola_strony': rola,
        'teza_glowna': teza_glowna,
        'sekcje': [rama, stan_fakt, subsumpcja, rozprawa, konkluzja],
        'czas_calkowity_minuty': '20-40 minut',
        'data_wygenerowania': datetime.now().isoformat(timespec='seconds'),
        'uwagi': (
            'Mowa końcowa to materiał roboczy — wymaga zaadresowania konkretnych '
            'wypowiedzi z protokołu (np. zeznań świadków cytowanych z imienia i daty). '
            'Operator uzupełnia punkty rozprawy z przeciwnikiem na podstawie '
            'rzeczywistego przebiegu postępowania.'
        ),
    }


# ─── Anti-cross (przygotowanie własnego świadka) ─────────────────────────────

def generuj_anti_cross(
    swiadek_imie: str,
    fakty_swiadek_zna: list,
    luki_swiadka: list,
    przewidywane_pytania_przeciwnika: Optional[list] = None,
) -> dict:
    """
    Przygotowuje świadka strony do pytań krzyżowych przeciwnika.

    Args:
        swiadek_imie: imię i nazwisko
        fakty_swiadek_zna: list[str] — co świadek wie z bezpośredniej wiedzy
        luki_swiadka: list[str] — czego NIE wie / co niepamięta / co tylko z relacji
        przewidywane_pytania_przeciwnika: opcjonalna lista

    Returns:
        dict z briefingiem anti-cross.
    """
    briefing = {
        'swiadek': swiadek_imie,
        'data_briefingu': datetime.now().isoformat(timespec='seconds'),
        'zasady_ogolne': [
            'Mów PRAWDĘ. Niezgodność z prawdą = krzywoprzysięstwo (art. 233 KK).',
            'Jeśli nie pamiętasz — powiedz "nie pamiętam". Nie zgaduj.',
            'Jeśli wiesz tylko z relacji — powiedz "słyszałem od X" / "nie widziałem osobiście".',
            'Odpowiadaj krótko: TAK / NIE / nie pamiętam. Nie improwizuj długich wypowiedzi.',
            'Po pytaniu prawnika strony przeciwnej — zatrzymaj się 2 sekundy. Sąd może odrzucić pytanie.',
            'Nie patrz na strony procesu — patrz na sąd.',
        ],
        'twoje_kotwice_faktyczne': fakty_swiadek_zna,
        'twoje_luki': [
            f'NIE WIEM/NIE PAMIĘTAM: {l} (odpowiadaj zgodnie z prawdą — to NIE osłabia naszego stanowiska)'
            for l in (luki_swiadka or [])
        ],
        'pytania_przewidywane': [],
    }

    przewidywane = przewidywane_pytania_przeciwnika or [
        ('Skąd zna Pan/Pani strony procesu?', 'Krótko opisać relację — fakty.'),
        ('Czy stronie przedstawionej tu zależy na korzystnym wyroku dla Pana/Pani?',
         'Odpowiedź: "Nie, mówię prawdę niezależnie od stron"'),
        ('Czy uzgadniał(a) Pan/Pani treść zeznań z pełnomocnikiem?',
         'NIE. Pełnomocnik tłumaczył mi tylko zasady formalne, nie treść.'),
        ('Czy miał(a) Pan/Pani jakikolwiek interes w sprawie?',
         'Odpowiadać zgodnie z prawdą — jeśli nie ma, mówić jednoznacznie "nie".'),
    ]

    briefing['pytania_przewidywane'] = [
        {'pytanie': p, 'rekomendowana_odpowiedz': r}
        for p, r in przewidywane
    ]

    return briefing


# ─── Punkty kluczowe świadka ─────────────────────────────────────────────────

def oblicz_punkty_kluczowe_swiadka(
    fakty_swiadek_zna: list,
    fakty_sporne: list,
) -> dict:
    """
    Oblicza punkty kluczowe — fakty świadka pokrywające się z faktami spornymi.

    Args:
        fakty_swiadek_zna: list[str]
        fakty_sporne: list[str]

    Returns:
        dict: {pokrycie_faktow_spornych: list, sila_swiadka: 1-5}
    """
    if not fakty_swiadek_zna or not fakty_sporne:
        return {
            'pokrycie_faktow_spornych': [],
            'sila_swiadka': 0,
            'rekomendacja': 'Świadek nie pokrywa faktów spornych — rozważ rezygnację z powołania.',
        }

    pokrycie = []
    for fs in fakty_sporne:
        # Heurystyka: czy słowa kluczowe z faktu spornego pojawiają się w tym co świadek wie
        fs_slowa = set(fs.lower().split())
        for fz in fakty_swiadek_zna:
            fz_slowa = set(fz.lower().split())
            wspolne = fs_slowa & fz_slowa
            wspolne_sensowne = {s for s in wspolne if len(s) >= 4}
            if len(wspolne_sensowne) >= 2:
                pokrycie.append({
                    'fakt_sporny': fs,
                    'wiedza_swiadka': fz,
                    'slowa_kluczowe_wspolne': sorted(wspolne_sensowne),
                })
                break

    sila = min(5, len(pokrycie))

    if sila == 0:
        rekomendacja = 'Brak pokrycia faktów spornych — świadek peryferyjny.'
    elif sila <= 2:
        rekomendacja = 'Pokrycie ograniczone — świadek może pomóc, ale nie kluczowy.'
    elif sila <= 4:
        rekomendacja = 'Świadek istotny — przygotuj go starannie (anti-cross).'
    else:
        rekomendacja = 'Świadek kluczowy — najwyższy priorytet anti-cross + symulacja przesłuchania.'

    return {
        'pokrycie_faktow_spornych': pokrycie,
        'sila_swiadka': sila,
        'rekomendacja': rekomendacja,
    }


# ─── Asystent rozprawy — memorandum „na salę" (F5) ───────────────────────────

def bank_ripost(linia_przeciwnika: Optional[list]) -> list[dict]:
    """
    Bank ripost na linię przeciwnika — do szybkiego użycia na sali. Każda pozycja:
    string (sam argument przeciwnika) albo {argument, riposta?, oparcie?}.
    Riposta podana → status 'gotowa'; brak → szkielet do uzupełnienia przed rozprawą.
    """
    bank = []
    for poz in (linia_przeciwnika or []):
        if isinstance(poz, dict):
            arg = poz.get("argument") or poz.get("teza") or "?"
            riposta = poz.get("riposta")
            oparcie = poz.get("oparcie") or poz.get("podstawa")
        else:
            arg, riposta, oparcie = str(poz), None, None
        bank.append({
            "argument_przeciwnika": arg,
            "riposta": riposta or ("DO UZUPEŁNIENIA: wskaż brak oparcia argumentu w materiale "
                                   "dowodowym lub w przepisie; powiąż ripostę z naszą tezą wiodącą."),
            "oparcie": oparcie,
            "status": "gotowa" if riposta else "do_uzupelnienia",
        })
    return bank


def memorandum_na_sale(
    rezim: str,
    rola_strony: str,
    teza_glowna: str,
    zarzuty_glowne: list,
    dowody_kluczowe: list,
    petitum: list,
    *,
    swiadkowie: Optional[list] = None,
    linia_przeciwnika: Optional[list] = None,
    sila_zarzutow: Optional[dict] = None,
) -> dict:
    """
    Scala materiały rozprawowe w jedno memorandum „na salę": mowa końcowa, plan
    przesłuchań, bank ripost na linię przeciwnika, mapa dowodów pod ręką oraz lista
    przepisów do szybkiego pakietu LEX. Kompozycja istniejących generatorów DanacoMowa
    — nie wprowadza nowej wiedzy prawnej; materiał roboczy do decyzji prowadzącego.
    """
    mowa = generuj_mowe_koncowa(rezim, rola_strony, teza_glowna, zarzuty_glowne,
                                dowody_kluczowe, petitum, sila_zarzutow)
    plan = generuj_plan_przesluchan(swiadkowie, rola_strony) if swiadkowie else []
    bank = bank_ripost(linia_przeciwnika)

    mapa_dowodow = [
        {"doc_id": d.get("doc_id", "?"), "fakt": d.get("fakt", "?"), "teza": d.get("teza")}
        for d in (dowody_kluczowe or []) if isinstance(d, dict)
    ]
    # przepisy pod ręką — do szybkiego `lex_pakiet` na sali (dedup z zachowaniem kolejności)
    przepisy, widziane = [], set()
    for z in (zarzuty_glowne or []):
        norma = z.get("norma_prawna") if isinstance(z, dict) else None
        if norma and norma not in widziane:
            widziane.add(norma)
            przepisy.append(norma)

    gotowych = sum(1 for r in bank if r["status"] == "gotowa")
    return {
        "tryb": "na salę",
        "rezim": rezim.lower(),
        "rola_strony": rola_strony.lower(),
        "teza_glowna": teza_glowna,
        "mowa_koncowa": mowa,
        "plan_przesluchan": plan,
        "bank_ripost": bank,
        "mapa_dowodow": mapa_dowodow,
        "przepisy_pod_reka": przepisy,
        "statystyki": {
            "ripost": len(bank), "ripost_gotowych": gotowych,
            "ripost_do_uzupelnienia": len(bank) - gotowych,
            "swiadkow": len(plan), "dowodow": len(mapa_dowodow), "przepisow": len(przepisy),
        },
        "uwaga": (
            "Memorandum 'na sale' to material roboczy. Riposty oznaczone "
            "'do_uzupelnienia' wymagaja opracowania przed rozprawa. Po brzmienie i "
            "orzecznictwo przepisu siegnij pakietem LEX (`lex_pakiet`) z listy "
            "'przepisy_pod_reka'. Decyzje podejmuje prowadzacy."
        ),
    }


# ─── CLI ─────────────────────────────────────────────────────────────────────

def cli():
    """CLI: generuj plan przesłuchań / mowę końcową dla bieżącej sprawy."""
    import argparse
    import json as _json
    import sys
    from pathlib import Path as _Path

    SILNIK_ROOT = _Path(__file__).resolve().parents[1]
    if str(SILNIK_ROOT) not in sys.path:
        sys.path.insert(0, str(SILNIK_ROOT))

    ap = argparse.ArgumentParser(
        description='DanacoMowa — plan przesłuchań i mowa końcowa'
    )
    ap.add_argument('--root', required=True, help='Katalog vault')
    ap.add_argument('--sygnatura', required=True, help='Sygnatura sprawy')
    ap.add_argument('--tryb', choices=['plan_przesluchan', 'mowa_koncowa', 'pelne'],
                    default='pelne', help='Co generować (domyślnie wszystko)')
    ap.add_argument('--swiadkowie-json',
                    help='Plik JSON z listą świadków (dla plan_przesluchan)')
    args = ap.parse_args()

    from danaco_index.index import DanacoIndex
    idx = DanacoIndex(args.root, args.sygnatura)
    naglowek = idx.load('naglowek_sprawy')
    if not naglowek:
        print("✗ Brak nagłówka sprawy. Najpierw DanacoBrief.", file=sys.stderr)
        sys.exit(2)

    rezim = naglowek.get('rezim', 'cywilny')
    rola = naglowek.get('rola_strony', 'powod')
    cel = naglowek.get('cel_procesowy', '')

    wynik = {'sygnatura': args.sygnatura, 'rezim': rezim, 'rola': rola}

    if args.tryb in ('plan_przesluchan', 'pelne'):
        swiadkowie = []
        if args.swiadkowie_json:
            swiadkowie = _json.loads(_Path(args.swiadkowie_json).read_text(encoding='utf-8'))
        if swiadkowie:
            wynik['plan_przesluchan'] = generuj_plan_przesluchan(
                swiadkowie, rola_strony=rola
            )
        else:
            wynik['plan_przesluchan'] = {
                'uwaga': 'Brak listy świadków — przekaż --swiadkowie-json',
            }

    if args.tryb in ('mowa_koncowa', 'pelne'):
        # Subsumpcje + zarzuty z vault dla mowy końcowej
        subs = idx.load('subsumpcje') or {}
        subsumpcje_lista = subs.get('lista', []) if isinstance(subs, dict) else []
        wynik['mowa_koncowa'] = generuj_mowe_koncowa(
            rezim=rezim, rola_strony=rola, cel_procesowy=cel,
            subsumpcje=subsumpcje_lista,
        )

    idx.save('mowa_pakiet', wynik)
    print(_json.dumps(wynik, ensure_ascii=False, indent=2, default=str))
    sys.exit(0)


if __name__ == '__main__':
    cli()
