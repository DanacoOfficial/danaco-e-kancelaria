---
name: danaco-tool-doreczenia-rejestr
description: >-
  Narzędzie MCP — rejestruje fakt doręczenia (kierunek, kanał, adresat, data) w sekcji
  doreczenia pliku .danaco-index i opcjonalnie uruchamia bieg terminu od daty doręczenia.
  Na wejściu przyjmuje dane doręczenia oraz opcjonalny opis terminu, na wyjściu zwraca
  identyfikator wpisu i powiązany węzeł czasu z liczbą dni pozostałych. Doręczenie bywa też
  zapalnikiem ścieżki delta, np. doręczenie wyroku uruchamiające termin apelacji.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-doreczenia-rejestr — specyfikacja narzędzia

> Rejestracja **doręczenia** — odnotowanie w `.danaco-index` (sekcja `doreczenia`) i,
> opcjonalnie, uruchomienie **biegu terminu** od daty doręczenia.

---

## 1. Tożsamość narzędzia

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-doreczenia-rejestr` |
| **Alias rozpoznawczy** | `tool` |
| **Alias engine (underscore)** | `doreczenia_zarejestruj` *(rodzina `doreczenia_`)* |
| **Rodzina** | SPECJALISTYCZNE (interfejs doręczeń etapu **redakcja** M6 i **delta**) |
| **Tryb** | **RW** (dopis `.danaco-index` sekcja `doreczenia` + ślad w logu; opcjonalnie węzeł czasu w magistrali) |
| **Powiązany etap / komponent** | **redakcja** · `danaco-mod-doreczenia` (M6) · **delta** (zapalnik = doręczenie) · komponent `danaco-doreczenia` |
| **Bramki** | **1** (DEADLINE-GATE — bieg terminu) · **7** |

---

## 2. Cel i rola (metodyka)

Doręczenie to **zdarzenie procesowe startujące terminy** — jego prawidłowe odnotowanie
jest warunkiem panowania nad czasem sprawy. Narzędzie zapisuje fakt doręczenia
(kierunek, kanał, adresat, data) i — gdy podano `termin` — **rejestruje węzeł czasu** w
magistrali z `data_zdarzenia = data_doręczenia` (bieg terminu).

Doręczenie bywa też **zapalnikiem delta** (np. doręczenie wyroku z uzasadnieniem →
re-run z delegaturą delta, termin apelacji) — patrz `stages/delta/sad-jako-adwersarz.md`.

### Podstawa prawna

- **Art. 131–147 KPC** — doręczenia: sposoby, fikcja doręczenia, skutki.
- **Art. 165 § 1 KPC + art. 111–115 KC** — bieg terminu od doręczenia.
- **Art. 1311a KPC** — doręczenia przez Portal Informacyjny zawodowemu pełnomocnikowi
  (data doręczenia = data zapoznania lub fikcja po 14 dniach).

---

## 3. Parametry wejściowe

| Nazwa | Typ | Wymag. | Opis |
|---|---|:--:|---|
| `katalog_sprawy` | `string (path)` | **TAK** | Ścieżka repo sprawy. |
| `sygnatura` | `string` | **TAK** | Sygnatura sprawy. |
| `doreczenie` | `object` | **TAK** | `{pismo, kanal, kierunek: wychodzace\|przychodzace, adresat, data_doreczenia}`. |
| `termin` | `object` | nie | `{nazwa, profil, rezim, termin_dni, podstawa}` — uruchamia węzeł czasu (bieg od doręczenia). |

**Format wejścia:** JSON.

---

## 4. Format wyjścia (koperta)

```json
{ "ok": true, "wersja": "1.0", "ostrzezenia": [], "dane": {
  "zarejestrowano": true,
  "doreczenie_id": "DOR-2024-018",
  "kierunek": "przychodzace",
  "data_doreczenia": "2024-07-01",
  "termin_powiazany": {
    "termin_id": "T-2024-040", "nazwa": "Apelacja", "termin_dni": 14,
    "data_uplywu": "2024-07-15", "dni_pozostalo": 9, "poziom": "ALERT"
  }
}}
```

Bez `termin` → `termin_powiazany: null`.

---

## 5. Kody błędów

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `E_DORECZENIA_REJESTR_001` | Brak `data_doreczenia` | odmowa — data jest zdarzeniem startowym terminu. |
| `E_DORECZENIA_REJESTR_002` | Nierozpoznany `kierunek` | użyj `wychodzace` \| `przychodzace`. |
| `E_DORECZENIA_REJESTR_003` | `termin` niespójny z reżimem (np. 14 dni dla zażalenia) | walidacja reżimowa — koryguj `termin_dni`. |
| `BRAK_UPRAWNIEN_ZAPISU` | Token RO próbuje zapisu | odmowa (RW). |

---

## 6. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| idempotentność | **CZĘŚCIOWA** (ten sam `doreczenie_id` nie duplikuje) |
| timeout | 10 000 ms |
| retry | NIE |
| efekty uboczne | dopis `.danaco-index` (sekcja `doreczenia`) + opcjonalny węzeł czasu + ślad w `danaco-log` |

---

## 7. Zależności

- **Repo:** zapis `.danaco-index` (sekcja `doreczenia`); węzeł czasu → magistrala terminów.
- **Narzędzia:** współpracuje z `danaco-tool-terminy-rejestr` (bieg terminu) i
  `danaco-tool-doreczenia-pakiet` (poprzedza — przygotowanie pakietu).
- **Delta:** doręczenie wyroku/postanowienia → zapalnik delta (re-run).

---

## 8. Reguły brzegowe i uwagi metodyczne (learning)

- **Data doręczenia jest święta.** To od niej biegnie termin — błąd tu kaskaduje na
  wszystkie czynności następcze.
- **Kierunek ma znaczenie.** `przychodzace` (od sądu/strony) zwykle uruchamia nasz
  termin; `wychodzace` (nasze pismo) — termin przeciwnika/sądu.
- **Fikcja doręczenia.** Portal Informacyjny: brak zapoznania w 14 dni = doręczenie z
  upływem 14. dnia — odnotuj świadomie, bo termin biegnie mimo braku odczytu.

> **Jak myśleć jak prawnik:** każde doręczenie to start zegara. Najpierw odnotuj fakt i
> datę, potem policz termin — odwrotna kolejność gubi sprawy na przedawnieniu/prekluzji.

**Powiązania:** `../../stages/redakcja/modules/danaco-mod-doreczenia.md` ·
`danaco-tool-doreczenia-pakiet.md` · `danaco-tool-terminy-rejestr.md` ·
`../../stages/delta/sad-jako-adwersarz.md` · `../../learning/semantyka-terminow.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
