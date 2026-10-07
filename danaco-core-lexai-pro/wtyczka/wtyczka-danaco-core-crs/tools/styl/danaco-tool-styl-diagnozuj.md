---
name: danaco-tool-styl-diagnozuj
description: >-
  Kontrakt API narzędzia styl_diagnozuj (RO), etap redakcja, bramka 6. Zwraca płaską diagnostykę językową pisma wg rygoru (liberalny/rygor/sciezka_sn): status, status_glebi, liczba_hedging, liczba_introductores_fortes, gestosc_formul, liczba_mostow_argumentacyjnych, srednia_skala_sily_zarzutu, teza_w_petitum, poziom_jakosci, naruszenia i listy znalezisk — bez zagnieżdżonego obiektu metryki. Nieznany rygor cicho spada do rygor (bez ostrzeżenia). Wejście: tekst, rygor. Daje pełny profil ilościowy, nie tylko PASS/FAIL.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-styl-diagnozuj — specyfikacja API

---

## 1. Rola i cel

Narzędzie **pełnej diagnostyki językowej pisma** — w odróżnieniu od binarnego
`danaco-tool-styl-waliduj`, zwraca **płaski zestaw pól ilościowych** jakości stylistycznej
wedle zadanego rygoru (`liberalny` / `rygor` / `sciezka_sn`). Mierzy m.in.: liczbę zwrotów
hedgingowych, liczbę introduktorów stanowczych, liczbę formuł osłabiających, gęstość formuł
procesowych, liczbę mostów argumentacyjnych, średnią skalę siły zarzutów, obecność tezy w
petitum i pełnię pinpointów — i wystawia **dwa niezależne statusy**: ogólny `status`
(PASS/FAIL) oraz `status_glebi` (głębia językowa: most + gęstość formuł), wraz z listą
naruszeń. To **panel kontrolny** stylu, nie tylko alarm.

### Metodyka prawnicza

Jakość pisma nie jest zero-jedynkowa — ma profil. Pismo może być wolne od fraz blokujących
(walidator PASS), a wciąż słabe: rozwlekłe, ubogie w mosty norma→autorytet, z zarzutami o
niskiej średniej sile. Diagnostyka ujmuje ten profil liczbowo i kalibruje go **rygorem**:
`sciezka_sn` to standard pisma kasacyjnego (najwyższa dyscyplina, gęstość mostów, zerowy
hedging), `rygor` to standard pisma procesowego pierwszej instancji, `liberalny` to
korespondencja/opinia wewnętrzna. Dobór rygoru to decyzja metodyczna zależna od audytorium
i wagi pisma (art. 3984 KPC dla skargi kasacyjnej narzuca rygor najwyższy). Metryka „teza w
petitum" egzekwuje koherencję: żądanie musi wynikać z uzasadnienia, nie wisieć w próżni.

---

## 2. Pozycja w pipeline

| Etap / komponent | Bramka | Użycie |
|---|---|---|
| `redakcja` | **6** | pełny profil jakości drafta wg rygoru pisma |
| `studio` | — | kalibracja sekcji do standardu (np. kasacja = `sciezka_sn`) |
| `sad` | — | ocena stanowczości i siły argumentacji |

---

## 3. Wejście (input)

| Parametr | Typ | Wymag. | Domyślnie | Opis |
|---|---|---|---|---|
| `tekst` | string | TAK | — | tekst pisma / sekcji |
| `rygor` | string | NIE | `"rygor"` | poziom: `liberalny` / `rygor` / `sciezka_sn` |

Format wejścia: **string + parametr**.

```json
{ "tekst": "…pełna sekcja uzasadnienia…", "rygor": "sciezka_sn" }
```

## 4. Wyjście (koperta)

Pole `dane` — pola **płaskie**, dokładne nazwy z silnika (BEZ zagnieżdżonego obiektu
`metryki`):

```json
{
  "rygor": "sciezka_sn",
  "status": "PASS",
  "status_glebi": "PASS",
  "znaleziska_zwroty_zakazane": [],
  "znaleziska_hedging_postawa": [],
  "liczba_introductores_fortes": 4,
  "liczba_formul_oslabiajacych": 0,
  "znaleziska_formuly_oslabiajace": [],
  "liczba_hedging": 0,
  "gestosc_formul": 0.12,
  "liczba_mostow_argumentacyjnych": 5,
  "srednia_skala_sily_zarzutu": 4.2,
  "pinpoint_pelny": true,
  "teza_w_petitum": true,
  "znaleziska_potocyzmy": [],
  "poziom_jakosci": "ekspercki",
  "naruszenia": [],
  "powod_glebi": []
}
```

`status` i `status_glebi` są **niezależne**: `status_glebi` mierzy wyłącznie głębię
językową (most argumentacyjny + gęstość formuł procesowych — W-bramki-4), `status` jest
ogólnym wynikiem wszystkich progów rygoru. `poziom_jakosci` to jedna z pięciu wartości:
`niedopuszczalny` / `poprawny` / `profesjonalny` / `ekspercki` / `elitarny`.

---

## 5. Błędy

Narzędzie nie ma dedykowanych kodów błędu — obsługuje puste wejście i nieznany rygor
**bez wyjątku**, cicho:

| Zachowanie | Warunek | Uwaga |
|---|---|---|
| Brak tekstu (`""`/`None`) | traktowany jak zwykły tekst do analizy | zwraca metryki na pustej treści, nie błąd |
| Nieznany `rygor` | spoza `{liberalny, rygor, sciezka_sn}` | cichy fallback do `rygor` — **bez** adnotacji o zamianie w odpowiedzi |
| `BLAD_WEWNETRZNY` | nieoczekiwany wyjątek silnika | jedyny prawdziwy kod błędu koperty; powtórz raz |

---

## 6. Kontrakt I/O

- Idempotentność: **TAK**.
- Timeout: 15 000 ms.
- Retry: NIE.
- Efekty uboczne: brak (RO).

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| SD-1 | Rygor dobiera się do **wagi pisma i audytorium** — kasacja = `sciezka_sn`, opinia wewnętrzna = `liberalny`. |
| SD-2 | PASS walidatora ≠ PASS diagnostyki — pismo bez fraz blokujących wciąż może być słabe profilem. |
| SD-3 | `teza_w_petitum=false` to poważne uchybienie koherencji (żądanie bez uzasadnienia). |
| SD-4 | Średnia siła zarzutu poniżej progu rygoru = sygnał do wzmocnienia mostów (norma+autorytet), nie do retoryki. |

---

## 8. Zależności

- **Engine:** `styl_api.diagnozuj` → `danaco_styl/diagnostyka_jezykowa_rozszerzona.py` (`DiagnostykaJezykowaRozszerzona.diagnozuj`) — słowniki hedgingu/formuł są wewnętrzne (Python), narzędzie NIE czyta `zwroty_i_wzorce.json` (ten katalog zasila `styl-waliduj`/`styl-most`, nie diagnostykę).
- **Bramka:** Gate 6.
- **Powiązane:** `danaco-tool-styl-most` (liczba mostów liczona niezależnie, nie jako wywołanie tego narzędzia).
- **LEX/Hub:** brak bezpośredniej.

---

## 9. Treść learningowa

**Wzorzec „profil, nie alarm":** diagnostyka pokazuje, *jak dobre* jest pismo, nie tylko
*czy* przejdzie. Niski wynik mostów przy zerowym hedgingu mówi: argumentacja jest stanowcza,
ale słabo zakotwiczona w normie — wzmocnij oparcie, nie ton.

**Wzorzec „rygor jak reżim procesowy":** tak jak reżim postępowania dyktuje wymogi formalne,
rygor dyktuje wymogi stylistyczne. Skarga kasacyjna (art. 3984 KPC) wymaga `sciezka_sn` —
najwyższej gęstości mostów i zerowego asekuranctwa. Pomyłka rygoru = pismo niedopasowane do
instancji.

**Pułapka „teza wisi w próżni":** `teza_w_petitum=false` znaczy, że żądasz czegoś, czego nie
uzasadniłeś (albo uzasadniasz coś, czego nie żądasz). To pęknięcie koherencji, które sąd i
przeciwnik natychmiast wykorzystają. Domknij pętlę uzasadnienie→petitum.

---

## 10. Powiązania

- `./danaco-tool-styl-waliduj.md` — wariant binarny (bramka 6).
- `./danaco-tool-styl-most.md` — most argumentacyjny (składnik metryki).
- `../../stages/redakcja/` — kalibracja drafta wg rygoru.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
