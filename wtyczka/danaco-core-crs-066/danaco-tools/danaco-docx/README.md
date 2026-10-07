# Danaco Docx — generator pism procesowych

**Komponent:** `danaco-tools/danaco-docx/`
**Wersja:** 1.0.0 (zainstalowane jako moduł w Danaco Core CRS)
**Status:** ✅ ukończone

Generator pism procesowych w formacie DOCX wg standardu Danaco LexAI Pro. Produkuje dokumenty spełniające standardy judykatury Sądu Najwyższego — pełna komparycja, struktura A–J, formatowanie Cambria 11 pt zgodne z profilem „pismo" silnika Danaco.

---

## Architektura

Komponent ładowany jako moduł Python bezpośrednio przez silnik Danaco LexAI Pro. Plik wejściowy `generator.py` udostępnia funkcje renderowania DOCX. Plik `server.py` opcjonalnie wystawia interfejs MCP (gdy używamy w Cowork Desktop) — w trybie ładowania bezpośredniego z silnika nie jest wymagany.

## Pliki komponentu

| Plik | Opis |
|---|---|
| `generator.py` | **Silnik renderujący** — template-based, otwiera szablon DOCX, wypełnia placeholdery `[xxx]`, dynamicznie buduje sekcje, zapisuje plik wyjściowy. Zachowuje pełne formatowanie Worda. |
| `config.py` | Konfiguracja: ścieżki, formatowanie (Cambria 11 pt, interlinia 1.15), 10 typów pism z rolami stron i domyślnymi tytułami |
| `operator_config.py` | Dane stałe operatora (imię, adres, e-Doręczenia, ePUAP, telefon) — automatycznie wstawiane w komparycji i podpisie |
| `server.py` | Wrapper MCP (opcjonalny tryb — udostępnia 9 narzędzi `docx_*` jako MCP server) |
| `__init__.py` | Marker pakietu Python |
| `manifest.json` | Manifest DXT (do ewentualnej dystrybucji jako rozszerzenie Cowork Desktop) |
| `requirements.txt` | Zależności: `mcp[cli]>=1.0.0`, `python-docx>=1.0.0` |
| `szablony/pismo_procesowe.docx` | Szablon DOCX (~35 KB, placeholdery `[xxx]`) |
| `icon.png` | Ikona (do dystrybucji DXT) |

---

## 9 narzędzi udostępnianych silnikowi

| Narzędzie | Funkcja |
|-----------|---------|
| `docx_create_pismo(dane, nazwa_pliku)` | Generuje pełne pismo DOCX z danych (typ, strony, wnioski, uzasadnienie) |
| `docx_get_schema(typ_pisma)` | JSON schema oczekiwanych danych dla typu pisma |
| `docx_list_typy_pism()` | Lista 10 obsługiwanych typów pism z opisem wymaganych pól |
| `docx_boilerplate(element, kontekst)` | Standardowe fragmenty — komparycja, petitum, podpis, klauzule |
| `docx_from_stan_sprawy(stan_path, typ_pisma)` | **Integracja z silnikiem** — generuje pismo bezpośrednio ze `stan-sprawy.json` |
| `docx_preview_struktura(dane)` | Podgląd struktury pisma (sekcje A–J) bez generowania pliku |
| `docx_operator_info(akcja, nowe_dane)` | Read/update danych operatora (kancelaria, adres, telefon) |
| `docx_walidacja(dane)` | Walidacja danych — sprawdza obowiązkowe pola per typ pisma |
| `docx_stats()` | Statystyki — liczba wygenerowanych pism, lokalizacja outputu |

---

## 10 obsługiwanych typów pism

| Typ | Tytuł domyślny | Role stron |
|---|---|---|
| `pozew` | POZEW | POWÓD ↔ POZWANY |
| `apelacja` | APELACJA | SKARŻĄCY ↔ STRONA PRZECIWNA |
| `zazalenie` | ZAŻALENIE | SKARŻĄCY ↔ STRONA PRZECIWNA |
| `sprzeciw` | SPRZECIW | POZWANY ↔ POWÓD |
| `odpowiedz-na-pozew` | ODPOWIEDŹ NA POZEW | POZWANY ↔ POWÓD |
| `wniosek` | WNIOSEK | WNIOSKODAWCA ↔ UCZESTNIK |
| `skarga` | SKARGA | SKARŻĄCY ↔ ORGAN |
| `zawiadomienie` | ZAWIADOMIENIE | POKRZYWDZONY ↔ PODEJRZANY |
| `akt-oskarzenia-prywatny` | PRYWATNY AKT OSKARŻENIA | OSKARŻYCIEL PRYWATNY ↔ OSKARŻONY |
| `replika` | REPLIKA | POWÓD ↔ POZWANY |

---

## Struktura pisma — wzorzec Danaco (sekcje A–J)

Każdy DOCX generowany przez `generator.py` ma strukturę:

```
A. KOMPARYCJA PROCESOWA
   - data i miejscowość
   - sąd + wydział + adres
   - sygnatura
   - powód/wnioskodawca/skarżący (z operator_config — automatycznie)
   - pozwany/przeciwna strona

B. TYTUŁ DOKUMENTU (wyśrodkowany, kapitaliki, 16 pt)

C. PODSTAWA PRAWNA I FAKTYCZNA
   C.1. Podstawa prawna (przepisy + orzecznictwo z bazy danaco-lex)
   C.2. Podstawa faktyczna (stan faktyczny)

D. WSTĘP I WPROWADZENIE (synteza sprawy)

E. WNIOSEK O ZABEZPIECZENIE (opcjonalnie)

F. PETITUM (numerowane roszczenia + wnioski procesowe)

G. UZASADNIENIE (5 rozdziałów — dynamicznie)

H. KONKLUZJA I WNIOSKI KOŃCOWE

Podpis: „Z poważaniem [imię nazwisko] (podpis)" (auto z operator_config)

I. ZAŁĄCZNIKI (numerowane 1-N)

J. SPIS TREŚCI (auto)
```

**Identyfikacja dokumentów w piśmie:** wyłącznie procesowo („umowa z dnia 10 stycznia 2025 r.") — bez identyfikatorów technicznych typu D001, nazw plików, sygnatur wewnętrznych itp. Zgodnie z dyscypliną źródłową silnika Danaco LexAI Pro (Blokada #6).

---

## Formatowanie (z `config.py`)

| Parametr | Wartość |
|---|---|
| Czcionka główna | **Cambria** |
| Body | 11 pt |
| Sekcje A., B., C. (poziom 1) | 14 pt |
| Rozdziały uzasadnienia (poziom 2) | 11.5 pt |
| Tytuł pisma | 16 pt (wyśrodkowany, kapitaliki) |
| Interlinia | 1.15 |
| Odstęp po akapicie | 6 pt |
| Odstęp przed rozdziałem | 9 pt |

---

## Operator skonfigurowany

Plik `operator_config.py` zawiera dane stałe wstawiane automatycznie w komparycji i podpisie:

```python
{
    "imie_nazwisko": "DARIUSZ NAHARNOWICZ",
    "imie_nazwisko_podpis": "Dariusz Naharnowicz",
    "adres_zamieszkania": "ul. gen. J. Hallera 81, 43-400 Cieszyn",
    "adres_korespondencji": "gen. J. Hallera 81, 43-400 Cieszyn",
    "adres_eDoreczen": "AE:PL-70381-43221-RDVWF-16",
    "adres_ePUAP": "DariuszNaharnowicz",
    "telefon": "48511768001",
    "email": "dnaharnowicz@naharnowicz.com.pl",
    "miejscowosc_pism": "Cieszyn",
}
```

Edycja: bezpośrednio w pliku, lub przez narzędzie `docx_operator_info(akcja="update", nowe_dane={...})`. Po edycji tworzy się `operator.json` (priorytet nad `DEFAULT_OPERATOR`).

---

## Lokalizacja wygenerowanych pism

Domyślnie: `BASE_DIR.parent / dane / tmp / docx-generated/`

Można przesłonić zmienną środowiskową:
```bash
DANACO_DOCX_OUTPUT=/sciezka/do/pism
```

W workflow z silnikiem Danaco LexAI Pro: po zatwierdzeniu kanwy pisma silnik kopiuje finalny DOCX do `dane/sprawy/[ID]/pisma/zlozone/`.

---

## Workflow z silnikiem Danaco LexAI Pro

### Scenariusz: generacja pisma po zatwierdzonej kanwie

```
1. Silnik przeprowadza sprawę przez Etapy 1-4 (analiza akt, kanwa, weryfikacja)
2. Operator zatwierdza kanwę (CP-X — checkpoint przed renderem)
3. Silnik wywołuje docx_from_stan_sprawy("dane/sprawy/[ID]/stan/stan-sprawy.json", typ_pisma="apelacja")
4. Generator czyta stan-sprawy.json — ekstrahuje strony, zarzuty, wnioski, uzasadnienie
5. Renderuje DOCX wg sekcji A-J + formatowania Cambria
6. Zapisuje do dane/sprawy/[ID]/pisma/robocze/<typ>_<sygnatura>_<data>.docx
7. Zwraca silnikowi ścieżkę pliku do zatwierdzenia
```

### Scenariusz: ręczne wywołanie przez operatora

```python
from danaco_docx import generator

dane = {
    "typ_pisma": "sprzeciw",
    "data": "2026-04-24",
    "sygnatura": "I C 1059/25",
    "sad": {"nazwa": "SĄD OKRĘGOWY W BIELSKU-BIAŁEJ", ...},
    "strony": {...},
    "wnioski": [...],
    "uzasadnienie": "...",
}

# Walidacja przed generowaniem
errors = generator.validate(dane)
if not errors:
    sciezka = generator.create_pismo(dane, nazwa_pliku="sprzeciw_I-C-1059-25.docx")
```

## Integracja z silnikiem Danaco LexAI Pro

Integracja z silnikiem zrealizowana przez `DocxBridge` w `danaco-lexai-pro/danaco_draft/docx_bridge.py`. Bridge mapuje strukturę vault (`draft_pisma.komparycja`, `petitum`, `uzasadnienie`) na schemat oczekiwany przez `generuj_pismo()` i wywołuje generator z szablonem A–J. DanacoDraft ma dwa tryby generowania DOCX:

1. Wbudowany — Cambria 11 pt, interlinia 1.15, prosta struktura (zawsze działa).
2. Przez DocxBridge — pełna struktura A–J (komparycja → podstawa prawna → wstęp → wnioski → petitum → uzasadnienie → konkluzja → załączniki).

---

## Wymagania

- Python 3.10+
- `python-docx>=1.0.0`
- `mcp[cli]>=1.0.0` *(wymagane tylko dla trybu MCP server, nie dla bezpośredniego ładowania z silnika)*

Instalacja: `pip install -r requirements.txt`

---

## Tryby uruchomienia

### Tryb A: bezpośrednie ładowanie z silnika *(domyślny w Danaco Core CRS)*

```python
from danaco_tools.danaco_docx import generator, config

dane = {...}
sciezka = generator.create_pismo(dane)
```

### Tryb B: MCP server (dla Cowork Desktop)

Konfiguracja w `mcp.json`:
```json
{
  "mcpServers": {
    "danaco-docx": {
      "command": "python",
      "args": ["-m", "danaco_tools.danaco_docx.server"],
      "cwd": "C:\\...\\danaco-core-crs",
      "env": {"PYTHONPATH": "C:\\...\\danaco-core-crs"}
    }
  }
}
```

Po restarcie Cowork — 9 narzędzi `docx_*` dostępnych dla silnika.

### Tryb C: instalacja jako DXT (rozszerzenie Cowork Desktop)

Plik `manifest.json` w katalogu pozwala na ewentualne spakowanie z powrotem do `.dxt` i instalację:

```cmd
Cowork Desktop → Settings → Extensions → Install from file → danaco-docx.dxt
```

---

Danaco Core CRS · Danaco Docx v1.0.0 · 2026
