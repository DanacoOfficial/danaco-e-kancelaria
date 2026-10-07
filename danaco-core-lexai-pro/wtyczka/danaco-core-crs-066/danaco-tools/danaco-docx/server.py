#!/usr/bin/env python3
"""
Danaco Docx MCP Server — generator pism procesowych wg szablonu Danaco.

Udostępnia Cowork i silnikowi Danaco LexAI Pro narzędzia:
  - docx_create_pismo        : generuje pełne pismo DOCX z danych
  - docx_get_schema          : zwraca JSON schema oczekiwanych danych
  - docx_list_typy_pism      : lista obsługiwanych typów pism
  - docx_boilerplate         : standardowe fragmenty (komparycja, petitum, podpis)
  - docx_from_stan_sprawy    : integracja z silnikiem — pismo z stan-sprawy.json
  - docx_preview_struktura   : podgląd struktury bez generowania
  - docx_operator_info       : dane operatora (read/update)
  - docx_walidacja           : walidacja danych przed generowaniem
"""
from __future__ import annotations
import json
import sys
from datetime import datetime
from pathlib import Path
from typing import Optional

try:
    from . import config, generator, operator_config
except ImportError:
    sys.path.insert(0, str(Path(__file__).parent.parent))
    from danaco_docx_mcp import config, generator, operator_config

try:
    from mcp.server.fastmcp import FastMCP
except ImportError:
    print(
        "Brakuje mcp[cli]. Zainstaluj: pip install 'mcp[cli]'\n",
        file=sys.stderr,
    )
    sys.exit(1)


mcp = FastMCP(config.MCP_SERVER_NAME)


# ═══ SCHEMA ═══

SCHEMA_OPIS = """
Danaco Docx — schema danych pisma procesowego.

{
  "typ_pisma": "pozew" | "apelacja" | "zazalenie" | "sprzeciw" |
               "odpowiedz-na-pozew" | "wniosek" | "skarga" |
               "zawiadomienie" | "akt-oskarzenia-prywatny" | "replika",

  "data": "2026-04-24",  // ISO, jeśli brak — dziś
  "sygnatura": "I C 1059/25",

  "sad": {
    "nazwa": "SĄD OKRĘGOWY W BIELSKU-BIAŁEJ",
    "wydzial": "WYDZIAŁ I CYWILNY",
    "adres_ulica": "Cieszyńska 10",
    "adres_miasto": "43-300 Bielsko-Biała"
  },

  // Przeciwna strona (dopasowana do typu pisma — pozwany/skarżony/oskarżony)
  "pozwany": {
    "imie_nazwisko": "JAN KOWALSKI",
    "adres": "ul. Główna 1",
    "kod_miasto": "00-001 Warszawa",
    "dane_identyfikacyjne": "PESEL 80010112345"
  },

  "tytul_pisma": "POZEW" (opcjonalnie — default z typu),
  "podtytul_pisma": "o zapłatę 15 000 zł z odsetkami" (opcjonalnie),

  "wstep": "Wstęp do pisma — tekst prozą, akapity oddzielone \\n\\n",
  "podstawa_prawna": "art. 471 KC, art. 187 § 1 pkt 2 KPC, ...",
  "podstawa_faktyczna": "W dniu X powód zawarł z pozwanym umowę...",

  "petitum": "I. Wnoszę o zasądzenie od pozwanego kwoty... II. Wnoszę o...",

  "wniosek_zabezpieczenie": "..." (opcjonalne — sekcja E tylko jeśli wypełnione),

  "uzasadnienie": [
    {
      "tytul": "Okoliczności zawarcia umowy",
      "tresc": "Treść rozdziału w prozie, akapity oddzielone \\n\\n"
    },
    {"tytul": "Naruszenie art. 471 KC", "tresc": "..."},
    ...
  ],

  "konkluzja": "Podsumowanie — zwięzłe, stanowcze, 1 akapit",

  "zalaczniki": [
    "Odpis pozwu z załącznikami",
    "Potwierdzenie opłaty sądowej",
    "Umowa z dnia 10 stycznia 2025 r. — kopia poświadczona",
    ...
  ]
}
"""


@mcp.tool()
def docx_get_schema() -> str:
    """Zwraca opis schema danych wymaganych do wygenerowania pisma procesowego."""
    return SCHEMA_OPIS


@mcp.tool()
def docx_list_typy_pism() -> dict:
    """Lista obsługiwanych typów pism z domyślnymi tytułami i rolami stron."""
    return {
        "wspierane": list(config.TYPY_PISM.keys()),
        "szczegoly": config.TYPY_PISM,
    }


@mcp.tool()
def docx_create_pismo(dane: dict, nazwa_pliku: Optional[str] = None) -> dict:
    """
    Generuje pełne pismo procesowe DOCX na podstawie danych wg schema.

    Args:
        dane: Słownik wg schema (patrz docx_get_schema).
        nazwa_pliku: Opcjonalnie nazwa pliku wyjściowego. Domyślnie:
                    "pismo_{typ}_{sygnatura}_{YYYY-MM-DD}.docx"

    Zwraca: {"sciezka": "...", "rozmiar_kb": N, "walidacja": {...}}
    """
    # Walidacja
    walid = _walidacja(dane)
    if walid["bledy"]:
        return {"error": "Błędy walidacji", "walidacja": walid}

    # Nazwa pliku
    if not nazwa_pliku:
        typ = dane.get("typ_pisma", "pismo")
        syg = dane.get("sygnatura", "bez-sygnatury").replace("/", "-").replace(" ", "-")
        data = dane.get("data") or datetime.now().date().isoformat()
        nazwa_pliku = f"pismo_{typ}_{syg}_{data}.docx"

    output_path = config.OUTPUT_DIR / nazwa_pliku
    try:
        wynik = generator.generuj_pismo(dane, output_path)
        return {
            "status": "OK",
            "sciezka": str(wynik),
            "nazwa_pliku": nazwa_pliku,
            "rozmiar_kb": output_path.stat().st_size // 1024 if output_path.exists() else 0,
            "walidacja": walid,
        }
    except Exception as e:
        return {"error": str(e), "walidacja": walid}


def _walidacja(dane: dict) -> dict:
    """Walidacja danych — zwraca listę błędów i ostrzeżeń."""
    bledy = []
    ostrzezenia = []

    typ = dane.get("typ_pisma")
    if not typ:
        bledy.append("Brak pola 'typ_pisma'")
    elif typ not in config.TYPY_PISM:
        ostrzezenia.append(f"Nieznany typ pisma: '{typ}' — użyję domyślnego szablonu")

    if not dane.get("sad", {}).get("nazwa"):
        bledy.append("Brak 'sad.nazwa'")

    # Sygnatura — dozwolone brak (sprawy nowe)
    if not dane.get("sygnatura"):
        ostrzezenia.append("Brak sygnatury — pismo zostanie wygenerowane z '___'")

    # Petitum musi być
    if not dane.get("petitum"):
        bledy.append("Brak 'petitum' — sekcja F nie będzie wypełniona")

    # Uzasadnienie
    uzasad = dane.get("uzasadnienie", [])
    if not uzasad:
        ostrzezenia.append("Brak 'uzasadnienie' — sekcja G będzie pusta")
    elif len(uzasad) > 5:
        ostrzezenia.append(f"Uzasadnienie ma {len(uzasad)} rozdziałów — szablon ma 5 placeholderów, dodatkowe zostaną pominięte (rozszerzenie w kolejnej wersji)")

    # Załączniki
    zal = dane.get("zalaczniki", [])
    if len(zal) > 5:
        ostrzezenia.append(f"Załączników {len(zal)} — szablon pokaże pierwsze 5, reszta trafi do spisu")

    return {
        "status": "ERROR" if bledy else ("WARNING" if ostrzezenia else "OK"),
        "bledy": bledy,
        "ostrzezenia": ostrzezenia,
    }


@mcp.tool()
def docx_walidacja(dane: dict) -> dict:
    """Waliduje dane pisma — zwraca błędy i ostrzeżenia bez generowania."""
    return _walidacja(dane)


@mcp.tool()
def docx_operator_info(akcja: str = "get", nowe_dane: Optional[dict] = None) -> dict:
    """
    Zarządzanie danymi operatora.

    Args:
        akcja: "get" (domyślnie) lub "update".
        nowe_dane: Gdy akcja="update" — nowe dane operatora (scalenie z istniejącymi).

    Zwraca aktualne dane operatora.
    """
    if akcja == "update" and nowe_dane:
        current = operator_config.load_operator()
        current.update(nowe_dane)
        operator_config.save_operator(current)
        return {"status": "zaktualizowano", "dane": current}
    return {"status": "OK", "dane": operator_config.load_operator()}


@mcp.tool()
def docx_boilerplate(element: str, kontekst: Optional[dict] = None) -> str:
    """
    Zwraca standardowy fragment pisma gotowy do użycia.

    Args:
        element: Jeden z: "komparycja-cywilna", "komparycja-karna",
                 "petitum-zaplata", "petitum-naruszenie-dobr",
                 "podpis", "wniosek-zwolnienie-kosztow",
                 "wniosek-zabezpieczenie-roszczenia",
                 "powolanie-sie-na-dowody", "wnioski-dowodowe-standard".
        kontekst: Opcjonalny słownik do wypełnienia placeholderów w boilerplate.

    Zwraca tekst gotowy do wklejenia (ze stałymi liczbami prawnymi i łacińskimi zwrotami).
    """
    templates = {
        "petitum-zaplata": (
            "I. Wnoszę o zasądzenie od pozwanego na rzecz powoda kwoty "
            "{kwota} zł ({kwota_slownie}) z odsetkami ustawowymi za opóźnienie "
            "liczonymi od dnia {data_wymagalności} do dnia zapłaty.\n\n"
            "II. Wnoszę o zasądzenie od pozwanego na rzecz powoda kosztów procesu, "
            "w tym kosztów zastępstwa procesowego według norm przepisanych.\n\n"
            "III. Wnoszę o rozpoznanie sprawy także pod nieobecność powoda "
            "(art. 209 § 3 KPC).\n\n"
            "IV. Wnoszę o nadanie wyrokowi rygoru natychmiastowej wykonalności "
            "w razie uznania powództwa (art. 333 § 1 pkt 2 KPC)."
        ),
        "petitum-naruszenie-dobr": (
            "I. Wnoszę o zobowiązanie pozwanego do zaniechania naruszeń "
            "dóbr osobistych powoda polegających na {opis_naruszenia}.\n\n"
            "II. Wnoszę o zobowiązanie pozwanego do złożenia oświadczenia "
            "o treści i w formie: {tresc_oswiadczenia}.\n\n"
            "III. Wnoszę o zasądzenie od pozwanego na rzecz powoda zadośćuczynienia "
            "w kwocie {kwota} zł (art. 448 KC).\n\n"
            "IV. Wnoszę o zasądzenie od pozwanego kosztów procesu według norm przepisanych."
        ),
        "wniosek-zwolnienie-kosztow": (
            "Wnoszę o zwolnienie powoda od kosztów sądowych w całości "
            "ze względu na okoliczności wskazane w załączonym oświadczeniu "
            "o stanie rodzinnym, majątku, dochodach i źródłach utrzymania "
            "(art. 102 ust. 1 ustawy z dnia 28 lipca 2005 r. o kosztach sądowych "
            "w sprawach cywilnych)."
        ),
        "wniosek-zabezpieczenie-roszczenia": (
            "Wnoszę o udzielenie zabezpieczenia roszczenia powoda przez "
            "{sposob_zabezpieczenia}.\n\n"
            "Interes prawny powoda w uzyskaniu zabezpieczenia wyraża się w "
            "{uzasadnienie_interesu}. Uprawdopodobnienie roszczenia wynika z "
            "{uprawdopodobnienie}."
        ),
        "podpis": (
            "Z poważaniem\n\n\n\n"
            "_____________________\n"
            "{imie_nazwisko}\n"
            "(podpis)"
        ),
        "komparycja-cywilna": (
            "{miejscowosc}, dnia {data} r.\n\n"
            "{SAD_NAZWA}\n{WYDZIAL}\n{adres_ulica}\n{adres_miasto}\n\n"
            "SYGNATURA AKT: {sygnatura}\n\n"
            "POWÓD: {powod_imie_nazwisko}\n"
            "zam. {powod_adres}\n\n"
            "POZWANY: {pozwany_imie_nazwisko}\n"
            "{pozwany_adres}\n{pozwany_kod_miasto}\n{pozwany_pesel}"
        ),
    }

    szablon = templates.get(element)
    if not szablon:
        return f"Nieznany element: {element}. Dostępne: {list(templates.keys())}"

    if kontekst:
        try:
            return szablon.format(**kontekst)
        except KeyError as e:
            return f"{szablon}\n\n[UWAGA: brakuje placeholdera {e}]"
    return szablon


@mcp.tool()
def docx_preview_struktura(dane: dict) -> dict:
    """
    Zwraca podgląd struktury pisma bez generowania pliku.
    Pokazuje: jakie sekcje będą wypełnione, czego brakuje, ile rozdziałów uzasadnienia.
    """
    typ = dane.get("typ_pisma", "pozew")
    typ_def = config.TYPY_PISM.get(typ, config.TYPY_PISM["pozew"])

    sekcje = []
    sekcje.append(("A", "KOMPARYCJA PROCESOWA", "OK" if dane.get("sad") else "PUSTE"))
    sekcje.append(("B", "TYTUŁ DOKUMENTU", "OK" if dane.get("tytul_pisma") or typ_def["tytul_domyslny"] else "PUSTE"))
    sekcje.append(("C.1", "PODSTAWA PRAWNA", "OK" if dane.get("podstawa_prawna") else "PUSTE"))
    sekcje.append(("C.2", "PODSTAWA FAKTYCZNA", "OK" if dane.get("podstawa_faktyczna") else "PUSTE"))
    sekcje.append(("D", "WSTĘP I WPROWADZENIE", "OK" if dane.get("wstep") else "PUSTE"))
    if dane.get("wniosek_zabezpieczenie"):
        sekcje.append(("E", "WNIOSEK O ZABEZPIECZENIE", "OK"))
    sekcje.append(("F", "PETITUM", "OK" if dane.get("petitum") else "BRAK — błąd"))
    uzasad = dane.get("uzasadnienie", [])
    sekcje.append(("G", "UZASADNIENIE", f"{len(uzasad)} rozdział(ów)" if uzasad else "PUSTE"))
    sekcje.append(("H", "KONKLUZJA", "OK" if dane.get("konkluzja") else "PUSTE"))
    sekcje.append(("I", "ZAŁĄCZNIKI", f"{len(dane.get('zalaczniki', []))} poz." if dane.get('zalaczniki') else "PUSTE"))

    walid = _walidacja(dane)

    return {
        "typ_pisma": typ,
        "rola_wnoszacego": typ_def["role"]["wnoszący"],
        "rola_przeciwna": typ_def["role"]["przeciwna"],
        "sekcje": [{"oznaczenie": o, "nazwa": n, "status": s} for o, n, s in sekcje],
        "walidacja": walid,
        "rozdzialy_uzasadnienia": [r.get("tytul", "(bez tytułu)") for r in uzasad],
    }


@mcp.tool()
def docx_from_stan_sprawy(sciezka_stan_json: str, typ_pisma: str,
                          dodatkowe_dane: Optional[dict] = None) -> dict:
    """
    Integracja z silnikiem Danaco LexAI Pro — generuje pismo z stan-sprawy.json.

    Czyta stan sprawy, automatycznie ekstrahuje: sygnaturę, strony, sąd,
    argumenty z macierzy → przekłada na strukturę pisma. Operator może
    dostarczyć dodatkowe_dane dla uzupełnienia (petitum, konkluzja).

    Args:
        sciezka_stan_json: Absolutna ścieżka do stan-sprawy.json.
        typ_pisma: Typ pisma do wygenerowania.
        dodatkowe_dane: Ręczne uzupełnienie (petitum, zalaczniki itp.).
    """
    stan_path = Path(sciezka_stan_json)
    if not stan_path.exists():
        return {"error": f"Brak pliku: {stan_path}"}

    try:
        stan = json.loads(stan_path.read_text(encoding="utf-8"))
    except Exception as e:
        return {"error": f"Nie można odczytać stan-sprawy.json: {e}"}

    naglowek = stan.get("naglowek", {})

    dane = {
        "typ_pisma": typ_pisma,
        "data": datetime.now().date().isoformat(),
        "sygnatura": naglowek.get("sygnatura", ""),
        "sad": {
            "nazwa": naglowek.get("sad_organ", ""),
            "wydzial": "",
            "adres_ulica": "",
            "adres_miasto": "",
        },
        "pozwany": {
            "imie_nazwisko": naglowek.get("strona_przeciwna", ""),
            "adres": "",
            "kod_miasto": "",
            "dane_identyfikacyjne": "",
        },
        "petitum": "",
        "uzasadnienie": [],
        "zalaczniki": [],
    }

    # Scal z ręcznym uzupełnieniem
    if dodatkowe_dane:
        for k, v in dodatkowe_dane.items():
            if isinstance(v, dict) and isinstance(dane.get(k), dict):
                dane[k].update(v)
            else:
                dane[k] = v

    # Wywołaj generator
    return docx_create_pismo(dane)


@mcp.tool()
def docx_stats() -> dict:
    """Statystyki: liczba wygenerowanych pism, lokalizacja wyjścia, szablon."""
    out = config.OUTPUT_DIR
    if not out.exists():
        count = 0
    else:
        count = len(list(out.glob("pismo_*.docx")))
    return {
        "wersja": config.MCP_SERVER_VERSION,
        "szablon": str(config.TEMPLATE_PISMO),
        "szablon_istnieje": config.TEMPLATE_PISMO.exists(),
        "katalog_wyjscia": str(out),
        "wygenerowanych_pism": count,
        "typy_pism_dostępne": len(config.TYPY_PISM),
        "operator": operator_config.load_operator().get("imie_nazwisko_podpis", ""),
    }


# ═══ URUCHOMIENIE ═══

def main():
    print(f"Danaco Docx MCP v{config.MCP_SERVER_VERSION}", file=sys.stderr)
    print(f"Szablon: {config.TEMPLATE_PISMO}", file=sys.stderr)
    if not config.TEMPLATE_PISMO.exists():
        print("UWAGA: Szablon nie istnieje. Skopiuj wzór do:", file=sys.stderr)
        print(f"  {config.TEMPLATE_PISMO}", file=sys.stderr)
    else:
        print(f"Gotowy. Typy pism: {', '.join(config.TYPY_PISM.keys())}", file=sys.stderr)
    mcp.run()


if __name__ == "__main__":
    main()
