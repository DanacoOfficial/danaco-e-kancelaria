---
name: danaco-tool-orchestrator-log
description: >-
  Narzędzie zapisu do nieusuwalnego dziennika decyzji orchestratora (danaco-log, append-only, R8), przyjmujące typy wpisów START, GATE, TAKEOVER, SAD, STOP, STOP_KONSULTACYJNY, EKSPORT, ERROR oraz PRZESIANIE (osobna sekcja przesianie[]). Opisuje format wpisu eksportowego z hash_integ, algorytm zapisu, reguły brzegowe LOG-1..LOG-7 (zakaz usuwania/edycji, jeden eksport = jeden wpis, błędy tylko w logu, nigdy w PDF) oraz prawa dostępu: orchestrator READ+APPEND, agenci i Hub READ ONLY.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-orchestrator-log

> Inwariant: **danaco-log NIEUSUWALNY** (append-only) · **R8 — dziennik decyzji**

---

## 1. Rola i cel

Narzędzie **zapisu do dziennika nieusuwalnego** (`danaco-log`). Każda istotna czynność
orchestratora — start agenta, PASS/FAIL, takeover, eksport, STOP konsultacyjny, decyzja
przesiania — zostawia wpis. Dziennik jest **append-only**: żadna operacja nie usuwa ani
nie modyfikuje istniejących wpisów.

### Metodyka prawnicza

Dziennik to **repertorium czynności** sprawy. Jego nieusuwalność realizuje wymóg
audytowalności: strona przeciwna na apelacji może zakwestionować sposób budowy linii czy
decyzję integracyjną — wówczas **pełna historia musi być dostępna** (art. 368 § 1 pkt 2–3
KPC — zarzuty apelacyjne wymagają wglądu w tok rozumowania). Brak możliwości modyfikacji
wpisu chroni integralność tej historii (nie da się „poprawić" przeszłości).

---

## 2. Rodzaje wpisów

| Typ wpisu | Wyzwalacz | Sekcja log |
|---|---|---|
| START | inicjacja agenta per etap | główna |
| GATE | wynik bramek (PASS/FAIL/POMINIĘTA) | główna |
| TAKEOVER | przejęcie ogniska (R2) | główna |
| SAD | wynik iteracji PETL (BRONI/UPADA/PRZEBUDOWY) | główna |
| STOP | propagacja twarda / zatrzymanie biegu | główna |
| STOP_KONSULTACYJNY | eskalacja do operatora (checkpoint) | główna |
| EKSPORT | 1 wpis = 1 eksport (DOPUSZCZONE/ZABLOKOWANE) | główna |
| ERROR | hash_mismatch / integralność / blokada | główna |
| PRZESIANIE | decyzja PRZYJĘTA/FLAGOWANA/ODRZUCONA per sekcja | `przesianie[]` |

---

## 3. Wejście (input)

```json
{
  "typ": "START|GATE|TAKEOVER|SAD|STOP|STOP_KONSULTACYJNY|EKSPORT|ERROR|PRZESIANIE",
  "etap": "string|null",
  "wywolanie": "bazowe | delta",
  "zapalnik": "string|null — opis (jeśli delta)",
  "klasa_zapalnika": "A|B|C|D|E|otwarta|null",
  "tresc": { "...": "pola właściwe dla typu wpisu (patrz §4/§5)" }
}
```

## 4. Format wpisu eksportowego (główny — 1 wpis = 1 eksport)

```json
{
  "timestamp": "ISO-8601 — klucz wersji",
  "wywolanie": "bazowe | delta",
  "zapalnik": "string|null",
  "klasa_zapalnika": "A|B|C|D|E|otwarta|null",
  "zakres": "string — co objął eksport",
  "artefakty": ["TYPE 1","TYPE 3","..."],
  "wynik": "DOPUSZCZONE | DO POPRAWY | ZABLOKOWANE | PASS | FAIL",
  "wyniki_delta": { "etap": "UTRZYMAJ|KORYGUJ|UZUPEŁNIJ|DODATKOWY|WYCOFANIE" },
  "wykonawca_per_etap": { "case": "danaco-agent-case", "ratio": "danaco_orchestrator" },
  "error_log": "string|null",
  "hash_integ": "SHA-256 — test integralności przed wysyłką"
}
```

## 5. Format wpisu przesiania (sekcja `przesianie[]` — append-only)

```json
{
  "timestamp": "ISO-8601",
  "sekcja": "string — sekcja vault",
  "etap": "string",
  "decyzja": "PRZYJĘTA | FLAGOWANA | ODRZUCONA",
  "tor": "automatyczny | orchestrator",
  "przyczyna": "string",
  "bramki_wynik": { "0": "PASS", "...": "..." }
}
```

`przesianie[]` jest **odrębną sekcją** logu — nie miesza się z wpisami eksportowymi.
Cel: audytowalność decyzji integracji na apelację (R8 — DZIENNIK-DECYZJI).

---

## 6. Algorytm (krok-po-kroku)

```
1. Walidacja: typ wpisu ∈ dozwolone (§2); pola wymagane dla typu obecne.
2. Wzbogacenie: dołącz timestamp (ISO-8601), wywolanie, zapalnik/klasa (jeśli delta).
3. Routing sekcji:
     typ == PRZESIANIE → append do danaco-log.przesianie[]
     pozostałe         → append do danaco-log (główna lista)
4. APPEND ONLY: dopisz wpis; ZAKAZ modyfikacji/usunięcia istniejących.
5. (EKSPORT) dołącz hash_integ (test treści wchodząca==wychodząca).
6. Zwróć potwierdzenie zapisu (id wpisu, timestamp).
```

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| LOG-1 | Append-only: żadna operacja nie usuwa ani nie modyfikuje istniejącego wpisu. |
| LOG-2 | 1 eksport orchestratora = dokładnie 1 wpis eksportowy. |
| LOG-3 | Decyzje przesiania trafiają do osobnej sekcji `przesianie[]`, nie mieszają się z eksportami. |
| LOG-4 | Błędy żyją WYŁĄCZNIE w danaco-log (nigdy w PDF) — czystość brandowa. |
| LOG-5 | Wpisy delta zawsze zawierają `zapalnik` + `klasa_zapalnika`. |
| LOG-6 | `wykonawca_per_etap` rozróżnia agenta (STAN 1) od orchestratora (STAN 2) per etap. |
| LOG-7 | hash_integ jest obowiązkowy we wpisie eksportowym (dowód integralności artefaktu). |

---

## 8. Prawa dostępu (per kontrakt SEKCJA 6)

```
danaco_orchestrator:  READ + APPEND   (NIE DELETE, NIE UPDATE)
danaco-agent-[etap]:  READ ONLY
danaco-most (Hub):    READ
```

---

## 9. Treść learningowa

**Wzorzec „repertorium":** dziennik to nie „log techniczny do debugowania" — to akta
czynności sprawy. Jego wartość ujawnia się na apelacji, gdy trzeba wykazać, *dlaczego*
linia wygląda tak a nie inaczej, *którą* sekcję orchestrator odrzucił i *z jakiej
przyczyny*. Stąd nieusuwalność i osobna sekcja przesiania.

**Pułapka „posprzątajmy log z błędów":** zakaz. Wpis ERROR jest częścią historii — jego
usunięcie zatarłoby fakt, że doszło do problemu (np. hash_mismatch, ZABLOKOWANE). Dziennik
jest świadectwem, nie brudnopisem.

**Pułapka „błąd do PDF, żeby operator wiedział":** odwrotnie. Błędy NIGDY nie trafiają do
PDF (czystość brandowa) — żyją wyłącznie w logu, skąd Hub/operator je odczytuje. PDF jest
czysty albo nieobecny.

**Wzorzec „jeden eksport, jeden wpis":** dyscyplina granularności. Nie loguj „po kawałku"
eksportu — jeden eksport orchestratora to jeden zwarty wpis z pełnym zakresem, artefaktami,
wykonawcami i hashem. To czyni dziennik czytelnym jako oś czasu czynności.

---

## 10. Powiązania

- `../SKILL.md` — narzędzie #5 (log).
- `../kanaly-wyjscia.md` — wpis eksportowy (1 eksport = 1 wpis).
- `../exit-states.md` — error_log dla STAN 3.
- `../../contracts/danaco-contract-orchestrator.md` — SEKCJA 5 (wpis log) i SEKCJA 6 (danaco-log, przesianie[], prawa dostępu).
- Inwariant R8 (PRZESIANIE-DWUTOROWE+DZIENNIK) — sekcja `przesianie[]`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
