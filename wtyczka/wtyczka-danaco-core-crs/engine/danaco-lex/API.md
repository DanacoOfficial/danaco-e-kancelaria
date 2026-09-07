---
name: danaco-lex-api
description: >-
  Odniesienie API klasy LexNavigator i odpowiadających jej narzędzi MCP lex_*
  serwera danaco-core. Dla każdej metody: sygnatura, parametry, kształt
  zwracanej wartości, warstwa i przykład — pokaz_artykul, pokaz_komentarz,
  wzmocnij, znajdz_linie, szukaj_tekst, szukaj_pojeciowo, szukaj, pakiet,
  wiernosc_cytatu (bramka 8, progi 0,5/0,3), stan_bazy, lex_trace_raport.
  Zawiera mapę metoda-narzędzie, katalog błędów brzegowych i pełny przykład
  diagnostyczny.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Danaco LEX — odniesienie API

Pełne odniesienie interfejsu zapytań bazy prawnej Danaco LEX: metody nawigatora `LexNavigator` (`lex_query.py`) i odpowiadające im narzędzia `lex_*` serwera `danaco-core`. Dla każdej pozycji: sygnatura, parametry, kształt zwracanej wartości, warstwa wyszukiwania, ślad prowenancji i przykład. Dostęp produkcyjny realizują wyłącznie narzędzia `lex_*`; bezpośrednie wywołania nawigatora pokazano do diagnostyki i odbudowy.

**Zasada wiążąca dla każdego wywołania:** rezultat zawsze rozwiązuje się do realnego rekordu bazy (z `id`/sygnaturą/oznaczeniem), a samo wywołanie zostawia wpis w rejestrze prowenancji (LEX_TRACE). Nie ma drogi pobrania prawa, która ten ślad omija.

---

## 1. Inicjalizacja

```python
from lex_query import LexNavigator
nav = LexNavigator("lex.db")     # leniwe wykrycie warstwy pojęciowej (_ma_semantyke)
...                              # praca
nav.close()                      # zamknięcie połączenia SQLite
```

Połączenie ma `row_factory = sqlite3.Row` (dostęp po nazwie kolumny). Instancja trzyma **własny LEX_TRACE** — jedna instancja odpowiada jednej sprawie, więc prowenancja gromadzi się w jej obrębie. W produkcji instancję tworzy serwer `danaco-core` raz, leniwie, i współdzieli przez narzędzia `lex_*`.

---

## 2. Odczyt po kluczu

### `pokaz_artykul(akt, numer) → dict | None` · narzędzie `lex_artykul`

Brzmienie jednostki redakcyjnej. Warstwa: **dokładna** (odczyt po kluczu `akt_skrot`+`numer`).

| Parametr | Typ | Znaczenie |
|---|---|---|
| `akt` | str | skrót aktu (`KK`, `KPC`, `Reg.USP`…) |
| `numer` | str/int | numer jednostki (`286`, `286a`) |

Zwraca `{oznaczenie, tytul, tekst}` lub `None`, gdy jednostki nie ma. Dla aktów paragrafowych `oznaczenie` ma postać „§ N SKRÓT". Ślad: `pokaz_artykul · {akt}:{numer} · dokladna`.

```python
art = nav.pokaz_artykul("KK", "286")
print(art["oznaczenie"], "—", art["tytul"])     # art. 286 KK — [Oszustwo]
print(art["tekst"][:120])
```

### `pokaz_komentarz(akt, numer) → list[dict]` · narzędzie `lex_komentarz`

Komentarze doktrynalne do przepisu. Warstwa: **dokładna**. Zwraca listę `{autor, tytul_artykulu, publikacja, tresc, sciezka}` (pusta, gdy brak — co jest informacją, nie błędem). Ślad niesie listę autorów.

```python
for k in nav.pokaz_komentarz("KPA", "7"):
    print(k["autor"], "—", k["publikacja"])
```

---

## 3. Powiązania (cross-reference)

### `wzmocnij(akt, numer, limit=50) → list[dict]` · narzędzie `lex_wzmocnij`

Orzeczenia powołujące dany przepis (z uwzględnieniem paragrafu), najnowsze pierwsze. Warstwa: **cross-ref** (most `orzeczenie_przepisy`). Zwraca listę `{sygnatura, sad_typ, data_wyroku, paragraf, lex_nr}`.

```python
for o in nav.wzmocnij("KK", "286", limit=5):
    print(o["sygnatura"], o["sad_typ"], "§", o["paragraf"], o["data_wyroku"])
```

### `znajdz_linie(fraza, limit=10) → list[dict]`

Linie orzecznicze dla zagadnienia (warstwa dokładna, BM25 nad tabelą `linie`). Zwraca `{tytul, autor, zagadnienie, liczba_cytowanych}`. W produkcji wynik wchodzi w skład `lex_pakiet`.

---

## 4. Wyszukiwanie

### `szukaj_tekst(fraza, typ="orzeczenie", limit=10) → list[dict]`

Warstwa **dokładna**, a przy niedoborze trafień dokłada **morfologiczną** (trigram na rdzeniach), odznaczając duplikaty. `typ`: `orzeczenie` | `artykul` | `komentarz`. Ślad oznacza warstwę `dokladna` albo `dokladna+morfo` — widać, czy zadziałała morfologia.

### `szukaj_pojeciowo(fraza, typ="orzeczenie", limit=10) → list[dict]`

Warstwa **pojęciowa** (LSA). Zwraca rekordy z polami `_typ`, `_id`, `_podobienstwo` (kosinus, zaokrąglony). Gdy baza nie ma warstwy pojęciowej — pusta lista (graceful). `typ`: `orzeczenie` | `komentarz` | `linia` | `artykul`.

### `szukaj(fraza, typ="orzeczenie", limit=10) → dict` · narzędzie `lex_szukaj`

Wejście hybrydowe: scala obie warstwy i zwraca `{fraza, typ, tekstowo:[...], pojeciowo:[...]}` — komponent dostaje precyzję i sens naraz.

```python
w = nav.szukaj("wprowadzenie w błąd kontrahenta", "orzeczenie", 5)
print([o["sygnatura"] for o in w["tekstowo"]])
print([(o.get("sygnatura"), o["_podobienstwo"]) for o in w["pojeciowo"]])
```

---

## 5. Agregat i wierność

### `pakiet(akt, numer) → dict` · narzędzie `lex_pakiet`

**Mechanizm wymuszający kompletność.** Jednym wywołaniem zwraca `{przepis, orzecznictwo, komentarze, linie}` — pełny obraz przepisu. To podstawowe narzędzie pracy komponentu DanacoLex: dopiero zestawienie normy z jej wykładnią pozwala ocenić, jak przepis działa. `master_lookup(akt, numer)` to alias `pakiet`. W wariancie produkcyjnym `lex_pakiet` przyjmuje dodatkowo `katalog_sprawy` i `sygnatura`, wpinając prowenancję bezpośrednio do rejestru sprawy.

```python
p = nav.pakiet("KPC", "117")     # prawo pomocy — komplet źródeł
print("przepis:", bool(p["przepis"]), "| orzeczeń:", len(p["orzecznictwo"]),
      "| komentarzy:", len(p["komentarze"]), "| linii:", len(p["linie"]))
```

### `wiernosc_cytatu(teza_pisma, sygnatura) → dict` · narzędzie `lex_wiernosc_cytatu`

Wejście **bramki 8**. Liczy kosinus między tezą pisma a tezą powoływanego orzeczenia w przestrzeni LSA. Zwraca `{sygnatura, podobienstwo, status}`:

| Status | Warunek | Znaczenie |
|---|---|---|
| `WIERNY` | podobieństwo ≥ 0,5 | cytat zgodny z treścią orzeczenia |
| `SLABY` | 0,3–0,5 | zgodność wątła — do przeglądu |
| `NACIAGANY` | < 0,3 | teza pisma nie wynika z orzeczenia |
| `BRAK_SEMANTYKI` | brak warstwy LSA | nie da się zmierzyć |
| `NIE_ZNALEZIONO` | sygnatury nie ma w bazie | — |
| `BRAK_WEKTORA` | brak wektora dla orzeczenia/zapytania | — |

Sygnalizacja wyprzedza, lecz nie zastępuje oceny merytorycznej prowadzącego.

---

## 6. Stan i prowenancja

### `stan_bazy() → dict` · narzędzie `lex_stan`

**Jedyne źródło statystyk** — liczy na żywo: `{akty, artykuly, orzeczenia, orzeczenie_przepisy, komentarze, linie, wektory_semantyczne, ma_semantyke}`. Każda liczba w dokumentacji pochodzi stąd; nie wpisuje się statystyk „z pamięci".

### `lex_trace_raport() → list[dict]`

Lista dotychczasowych wywołań (prowenancja). Każdy wpis: `{metoda, argument, warstwa, liczba, zrodla, ms}`. Materiał dla bramki 3 i sekcji LEX_TRACE pisma.

---

## 6a. Narzędzia nadzoru bazy (poziom CAŁEGO KORPUSU — nie mylić z 2–6)

Cztery dodatkowe narzędzia `lex_*`, zdefiniowane w `danaco_server/tools/lex.py`, ale delegujące do modułu `lex_aktualnosc.py` (dokumentacja: `AKTUALNOSC.md`), NIE do `LexNavigator`. Działają na poziomie **całego pakietu/korpusu**, nie pojedynczej normy czy sprawy — nie wywołuje się ich w typowej analizie prawnej.

### `lex_aktualnosc(prog_przeglad_dni=180, prog_przestarzaly_dni=365, dzis="") → dict` · narzędzie `lex_aktualnosc`

Raport wieku **każdego z 56 aktów** (status `AKTUALNY`/`DO_PRZEGLADU`/`PRZESTARZALY`/`NIEUSTALONY` wg `wersja_od`). **Brak parametru normy/artykułu** — nie da się nim sprawdzić jednej normy. Nie mylić z kontrolą R1 (per-norma, na dzień zdarzenia) opisywaną w niektórych plikach `components/ratio-group/` — takiej kontroli żadne narzędzie tu nie realizuje (zob. `README.md`).

### `lex_manifest(znacznik="") → dict` · narzędzie `lex_manifest`

Deterministyczny odcisk (sha256) stanu całej bazy — znacznik synchronizacji dla hosta. Nie o integralności plików (to `verify_lex.py`/`MANIFEST.json`) — o treści bazy.

### `lex_synchronizacja_diff(manifest_poprzedni: dict) → dict` · narzędzie `lex_synchronizacja_diff`

Porównuje wcześniej zapisany manifest z bieżącym stanem — co się zmieniło w korpusie (akty dodane/usunięte/zmienione). Narzędzie utrzymaniowe (host/CI), nie analityczne.

### `lex_prowenancja_orzeczenia(orzeczenie: dict) → dict` · narzędzie `lex_prowenancja_orzeczenia`

**Bramka INGESTU** — waliduje, czy kandydat na nowe orzeczenie (dict: `sygnatura`, `sad`, `data_wyroku`, `zrodlo`, `teza`) ma komplet pól, ZANIM mógłby wejść do bazy. Zwraca `{przyjete, braki}`. Nie dotyczy orzeczeń już w bazie ani cytatów w piśmie — to **nie** jest narzędzie do przygotowania cytatu do bramki 3 (tym zajmuje się `lex_wiernosc_cytatu`, sekcja 5).

---

## 7. Mapa metoda → narzędzie

| Metoda nawigatora | Narzędzie `lex_*` | Warstwa | Bramka |
|---|---|---|---|
| `pokaz_artykul` | `lex_artykul` | dokładna | — |
| `pokaz_komentarz` | `lex_komentarz` | dokładna | — |
| `wzmocnij` | `lex_wzmocnij` | cross-ref | — |
| `znajdz_linie` | (w `lex_pakiet`) | dokładna | — |
| `szukaj` | `lex_szukaj` | hybrydowa | — |
| `pakiet` / `master_lookup` | `lex_pakiet` | agregat | 3 |
| `wiernosc_cytatu` | `lex_wiernosc_cytatu` | pojęciowa | 8 |
| `stan_bazy` | `lex_stan` | — | — |
| `lex_trace_raport` | (prowenancja) | — | 3 |

---

## 8. Błędy i przypadki brzegowe

- **Brak jednostki/komentarza** → `None` / lista pusta — to informacja, nie wyjątek; system odnotowuje brak wprost w piśmie.
- **Brak warstwy pojęciowej** → `szukaj_pojeciowo` zwraca `[]`, `wiernosc_cytatu` zwraca status `BRAK_SEMANTYKI`. Baza działa dalej w warstwach dokładnej i morfologicznej.
- **`lex.db` nierozpakowana** → narzędzie `capabilities` raportuje brak (`lex_db`), a obecność cytatów prawnych przy braku bazy skutkuje twardą blokadą po stronie audytu.
- **Akt spoza bazy** → `pokaz_artykul` zwróci `None`; powiązanie pozostaje osierocone i trafia do wykazu `GAPY_LEX.md` (nie znika).

---

## 9. Pełny przykład diagnostyczny

```python
import sys; sys.path.insert(0, ".")
from lex_query import LexNavigator
nav = LexNavigator("lex.db")

p = nav.pakiet("KK", "286")                       # komplet o oszustwie
teza = "Sprawca działał w celu osiągnięcia korzyści majątkowej, "\
       "wprowadzając pokrzywdzonego w błąd co do zamiaru zapłaty."
syg  = p["orzecznictwo"][0]["sygnatura"]
print(nav.wiernosc_cytatu(teza, syg))             # {sygnatura, podobienstwo, status}
print(nav.stan_bazy())                            # liczby rekordów
import json; print(json.dumps(nav.lex_trace_raport(), ensure_ascii=False)[:600])
nav.close()
```

Albo bez kodu — wbudowane demo nawigatora: `python3 lex_query.py --db lex.db --demo`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
