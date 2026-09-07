---
name: danaco-tool-hub-brief
description: >-
  Specyfikacja API narzędzia MCP danaco-tool-hub-brief (alias hub_brief_akceptuj, tryb RW), realizującego przejście stanu briefu redakcyjnego DO_AKCEPTACJI→ZAAKCEPTOWANY z migawką wersji sekcji fakty/strategia/cytaty i hashem grafu. Opisuje parametry wejścia, format koperty envelope v1.0, kody błędów E_HUBBRIEF_001-003 (brak briefu, brief nieaktualny, graf niewalidny), kontrakt I/O i inwariant: zapis sekcji wpływającej cofa akceptację, by pismo nie powstało z nieaktualnej podstawy.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-hub-brief — specyfikacja API

---

## 0. Czym jest ten plik

Kontrakt API pobrania/zatwierdzenia briefu redakcyjnego przez operatora (preset `akcept_brief`). Maszyna stanów:
`DO_AKCEPTACJI → ZAAKCEPTOWANY` z migawką podstawy. Tu: parametry, koperta, błędy, kontrakt I/O. **Inwariant:**
późniejszy zapis sekcji wpływającej cofa akceptację (NIEAKTUALNY) — pismo nie powstaje z cofniętej podstawy.

---

## 1. Tożsamość

| Pole | Wartość |
|---|---|
| Nazwa kanoniczna | `danaco-tool-hub-brief` |
| Alias engine | `hub_brief_akceptuj` |
| Rodzina | `hub_` |
| Tryb | RW |
| Cel | Akceptacja briefu przez operatora: przejście `DO_AKCEPTACJI→ZAAKCEPTOWANY` z migawką (wersje sekcji fakty/strategia/cytaty + hash grafu). |
| Powiązany etap/komponent | Brama przed `redakcja`; preset `akcept_brief`; lustro checkpointu BRIEF orchestratora. Kanał 2. |
| Zależności | `.danaco-index` (sekcje fakty/strategia/cytaty), `zbierz_stan` (pilnuje aktualności). |

---

## 2. Parametry wejścia

| Nazwa | Typ | Wymagalność | Opis | Przykład |
|---|---|---|---|---|
| `katalog_sprawy` | string (path) | **wymagany** | Ścieżka repo sprawy. | `"/srv/danaco/sprawy/II_K_1329-24"` |
| `sygnatura` | string | **wymagany** | Sygnatura akt. | `"II K 1329/24"` |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta envelope v1.0)

```json
{
  "ok": true, "wersja": "1.0",
  "dane": {
    "stan_briefu": "ZAAKCEPTOWANY",
    "migawka": {
      "wersja_fakty": 12,
      "wersja_strategia": 8,
      "wersja_cytaty": 5,
      "hash_grafu": "sha256:4c2f…"
    },
    "akceptowal": "operator",
    "timestamp": "2026-06-29T14:05:00Z"
  },
  "ostrzezenia": []
}
```

| Pole `dane.*` | Typ | Opis |
|---|---|---|
| `stan_briefu` | enum `DO_AKCEPTACJI\|ZAAKCEPTOWANY` | Stan po operacji. |
| `migawka` | object | Wersje sekcji wpływających + hash grafu w chwili akceptacji (klucz wykrywania NIEAKTUALNY). |
| `akceptowal` | const `operator` | Jedyny autoryzowany akceptujący (wyjątek od rozdziału autorytetu). |
| `timestamp` | ISO-8601 | Czas akceptacji. |

**Błąd:** koperta `ok:false`.

---

## 4. Kody błędów

| Kod | Opis | Zachowanie |
|---|---|---|
| `E_HUBBRIEF_001` | `BRAK_BRIEFU` — brief jeszcze nie powstał. | Najpierw wygeneruj brief (preset `pismo`); akceptacja niemożliwa. |
| `E_HUBBRIEF_002` | `BRIEF_NIEAKTUALNY` — podstawa zmieniła się po powstaniu briefu. | Regeneracja briefu (preset `pismo`); dopiero potem akceptacja. Pismo nie z cofniętej podstawy. |
| `E_HUBBRIEF_003` | Sekcje fakty/strategia/cytaty niedostępne (graf niewalidny). | STOP; `danaco-tool-sprawa-waliduj`. |
| `KOD_BRAK_UPRAWNIEN_ZAPISU` | RW bez kontekstu zapisu. | Eskaluj. |

---

## 5. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| Idempotentność | TAK na poziomie skutku (powtórna akceptacja niezmienionego briefu = ZAAKCEPTOWANY z tą samą migawką). |
| Timeout | 5 000 ms |
| Retry | NIE przy `E_HUBBRIEF_001/002` (świadome stany); retry ×1 przy `KOD_BLAD_WEWNETRZNY`. |
| Efekty uboczne | Zmiana stanu briefu + zapis migawki; późniejszy zapis sekcji wpływającej cofa akceptację (NIEAKTUALNY). |

---

## 6. Powiązania

- Lustro orchestratora: [`../orchestrator/danaco-tool-orchestrator-checkpoint.md`](../orchestrator/danaco-tool-orchestrator-checkpoint.md) (punkt BRIEF)
- Poprzedza: `redakcja` (preset `pismo` po akceptacji)
- Pilnuje aktualności: `zbierz_stan` (most)
- Indeks API: [`../_index.md`](../_index.md)

---

## 7. Uwagi metodyczne

Brief to **kontrakt treści pisma**: teza, żądania, podstawa — zatwierdzony przez człowieka zanim agent zacznie
redakcję. Migawka wersji sekcji (fakty/strategia/cytaty) + hash grafu to mechanizm wykrywania dryfu: jeśli po
akceptacji ktoś zmieni którąkolwiek sekcję wpływającą, akceptacja automatycznie wygasa (`BRIEF_NIEAKTUALNY`),
bo pismo redagowane z nieaktualnej podstawy byłoby procesowo wadliwe. Akceptacja briefu to jeden z nielicznych
autoryzowanych wyjątków od rozdziału autorytetu (operator decyduje, nie agent).

## 8. Rozbieżności ze SPEC

- **Nazwa kanoniczna vs zakres engine:** SPEC `danaco-tool-hub-brief` opisuje „pobranie / zatwierdzenie briefu". Engine ma jedną funkcję `hub_brief_akceptuj` (zatwierdzenie). Pobranie/podgląd briefu realizuje `hub_pulpit` (sekcja redakcja) / preset `akcept_brief` w `hub_plan`. API-spec dokumentuje akceptację (RW); część „pobranie" = odczyt przez pulpit (RO). Ujednolicenie (czy wystawić jawny `hub_brief_pobierz`) = `tbd-07`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
