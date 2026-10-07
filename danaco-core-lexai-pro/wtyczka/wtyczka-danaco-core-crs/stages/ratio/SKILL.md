---
name: danaco-ratio
description: >-
  Trzeci etap pipeline (case → akta → ratio → strategia → sad → redakcja), uruchamiany po danaco-akta — subsumpcyjne serce rozumowania prawniczego. Podciąga ustalony stan faktyczny pod normę i wyprowadza skutek jako kotwicę 5-elementową (norma/próg/fakt/dowód/skutek). Buduje warstwę prawną: podstawy normatywne z metrykami temporalnymi, linie orzecznicze z rankingiem siły, kontrolę konstytucyjną (warunkowo), subsumpcję i argumentację. Bramki: 0, 3 (blokująca), 7, 8. Zasila linią wiodącą strategię.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---
# danaco-ratio — Warstwa prawna: normy · orzecznictwo · subsumpcja · argumentacja

> **Zasada naczelna etapu:** ratio jest *mostem* między ustalonym faktem a skutkiem
> prawnym. Akta dostarczyły **fakt** (mapa dowodowa W2) i **narrację przeciwnika**
> (hipotezy niewiarygodności). Ratio dokłada **prawo** i wiąże oba w **kotwicę
> 5-elementową** — atom każdej linii argumentacyjnej. Bez tego mostu pismo przegrywa
> mimo dobrego stanu faktycznego.

---

## Cel etapu

Wytworzyć policzalną, audytowalną i gotową do pisma **warstwę prawną sprawy**:
komplet norm (z metryką temporalną i prawem intertemporalnym), linie orzecznicze
(z rankingiem siły zależnym od reżimu procesowego), subsumpcję faktów pod normy
w postaci kotwic 5-elementowych (warianty A/B/C), argumentację nieoczywistą oraz
listę **kandydatów na linię wiodącą** zasilającą etap `danaco-strategia` (formuła S, P8).

**Dla kogo:** dla orchestratora (synteza, eksport artefaktu „Analiza prawna") i dla
`danaco-agent-strategia` (który czyta `kandydaci_linia` i liczy siłę linii).

---

## 1. Dlaczego subsumpcja jest rdzeniem (learning)

Subsumpcja to czynność, w której prawnik **podciąga ustalony fakt pod normę** i
wyprowadza skutek. Klasyczny sylogizm prawniczy ma trzy ogniwa: norma → fakt → skutek.
Danaco rozwija go do **pięciu**, bo dwa dodatkowe ogniwa decydują o *wytrzymałości*
argumentu na rozprawie:

```
                 KOTWICA 5-ELEMENTOWA  (atom subsumpcji)
   ┌─────────┬──────────────────────────────────────────────────────────┐
   │ NORMA   │ przepis: artykuł / § / pkt (pełna podstawa)                │
   │         │ + R1 SENTINEL-TEMPORALNY: brzmienie z CHWILI ZDARZENIA     │
   │ PRÓG    │ przesłanki hipotezy normy (warunki zastosowania)           │
   │ FAKT    │ konkretne fakty wypełniające próg (pinpoint W2 z akta)      │
   │ DOWÓD   │ środek dowodowy potwierdzający fakt (pinpoint mapy dow.)    │
   │ SKUTEK  │ dyspozycja normy → żądanie / zarzut / skutek prawny        │
   └─────────┴──────────────────────────────────────────────────────────┘
                    Siła kotwicy = siła NAJSŁABSZEGO ogniwa (model min → P8)
```

- **PRÓG** zmusza do rozpisania przesłanek normy — bez tego subsumpcja jest życzeniowa.
- **DOWÓD** wiąże fakt z konkretnym środkiem dowodowym — bez tego teza jest gołosłowna
  (art. 6 KC: ciężar dowodu obciąża tego, kto z faktu wywodzi skutki prawne).

Kotwica z mocną normą, ale bez dowodu faktu, jest **słaba** — i tak musi być oceniona.

---

## 2. Pipeline etapu — M0 + 5 modułów (SEKWENCYJNY)

```
     ┌──────────────────────── danaco-agent-ratio ────────────────────────┐
     │                                                                     │
 vault.case ──► M0 SENTINEL  (go/no-go: LEX_TRACE + R9 aktualność)         │
 vault.akta      │  GO ▼                NO-GO ► orchestrator-checkpoint     │
     │      M1 PODSTAWY ──── R1 sentinel-temporalny per norma · P2 ≥5/≥3   │
     │           ▼                                                          │
     │      M2 ORZECZNICTWO  R7 ranking siły per reżim · P5 most · ≥3/koło │
     │           ▼                                                          │
     │      M3 ZGODNOŚĆ [WARUNKOWY] ─ aktywny tylko gdy kwestia konst.     │
     │           ▼                    (nieaktywny → bramka 7 POMINIĘTA)    │
     │      M4 SUBSUMPCJA [KEYSTONE]  kotwice 5-el. · R1 per kotwicę · ≥3  │
     │           ▼                                                          │
     │      M5 ARGUMENTACJA  klauzule generalne · lex specialis · synteza  │
     │           ▼                                                          │
     │      kandydaci_linia ──────────────────────────► danaco-strategia  │
     └─────────────────────────────────────────────────────────────────────┘
```

> **R1 musi poprzedzać M4.** Błąd temporalny w normie = błąd w kotwicy = KEYSTONE FAIL.
> Dlatego sentinel temporalny wykonujemy w M1 i powtarzamy *per kotwicę* w M4 — nie po.

| Moduł | Nazwa | Aktywacja | Bramki | Kluczowa reguła |
|---|---|---|---|---|
| M0 | `danaco-mod-sentinel` | ZAWSZE | go/no-go + R9 | LEX_TRACE; gate aktualności |
| M1 | `danaco-mod-podstawy` | ZAWSZE | 0, 2, 3 | R1 sentinel-temporalny; P2 ≥5/≥3 |
| M2 | `danaco-mod-orzecznictwo-ratio` | ZAWSZE | 2, 3, 8 | R7 ranking siły; P5 most |
| M3 | `danaco-mod-zgodnosc` | WARUNKOWY | 7 (POMINIĘTA) | test proporcjonalności |
| M4 | `danaco-mod-subsumpcja` | ZAWSZE | 0, 2, 7, 8 | kotwica 5-el.; R1 per kotwicę |
| M5 | `danaco-mod-argumentacja` | ZAWSZE | 7, 8 | argument nieoczywisty + autorytet |

---

## Wywołanie bazowe — kiedy i co agent robi

**Warunek wejścia (bieg bazowy):** po ukończeniu `danaco-akta`. Zależność **TWARDA** — ratio
wymaga mapy faktów/dowodów (W2) i hipotez niewiarygodności z akta oraz reżimu/terminów
z case.

**Wejście (READ):**
```
vault.akta:  rekonstrukcja_warstwowa (W1/W2/W3), mapa_dowodowa,
             dekompozycja_narracji, hipotezy_niewiarygodnosci
vault.case:  rezim_procesowy, zdarzenie.data, terminy (READ — nie ponowne wywołanie)
```

**Sekwencja modułów (bieg bazowy):** M0 (go/no-go) → M1 (podstawy + R1) → M2 (orzecznictwo
+ R7 + P5) → M3 [warunkowy] → M4 (kotwice 5-el. KEYSTONE) → M5 (argumentacja). Po M5:
synteza `kandydaci_linia` → `etap_waliduj` → zapis do `danaco-agent-vault (ratio)`.

## Wywołanie delta — kiedy i co agent weryfikuje

**Warunek wejścia (delta):** orchestrator nadaje wywołanie `delta`; istnieje poprzedni
wynik w `danaco-vault (sekcja: ratio)`.

**KROK 0 (obligatoryjny, przed każdym modułem):**
```
1. READ danaco-vault (sekcja: ratio) — poprzedni wynik
2. READ opis_zapalnika z promptu orchestratora
3. M0 SENTINEL: GO/NO-GO + R9 — czy normy/orzeczenia nie zdezaktualizowały się
   między wersją bazową a datą zapalnika (R9 → R1, jeśli norma znowelizowana/uchylona)
4. TEST twardego warunku powrotu do akt (R6 — trójstanowy; ../delta/twardy-warunek-akt.md)
```

**Zadania delta per moduł:** weryfikacja podstaw (nowe/podważone normy + R1),
orzecznictwa (nowe powołania, R7), subsumpcji (aktualność kotwic wobec nowego materiału).
Warunki szczególne: zapalnik = niekorzystne rozstrzygnięcie sądu → kotwica per zarzut
zaskarżenia (sąd jako adwersarz); zapalnik = stagnacja → kotwica skargi na przewlekłość.

**Wynik delta:** `UTRZYMAJ / KORYGUJ / UZUPEŁNIJ / DODATKOWY / WYCOFANIE (R5)`. Zapis do
`danaco-agent-vault-delta` (nowy per sesja; NIE nadpisuje wyniku bazowego).

---

## Segregacja uprawnień

```
READ:  vault / index / log (VPS) — wszystkie sekcje (w szczególności: akta, case)
WRITE: danaco-agent-vault (ratio) — sekcje per moduł  [bieg bazowy]
       LUB danaco-agent-vault-delta — sekcja delta-ratio per sesja  [delta]
BRAK:  danaco-agent-vault (inne etapy: case/akta/strategia/sad/redakcja)
studio_analiza_prawna: NIE (artefakt „Analiza prawna" tworzy orchestrator z syntezy
                       wyniku ratio; studio dostępne WYŁĄCZNIE dla danaco-agent-redakcja)
```

---

## Bramki jakości

| Bramka | Warunek | Waga | Gdy FAIL |
|---|---|---|---|
| **0 — temporalna (R1)** | norma obowiązywała w chwili zdarzenia (tempus regit actum) | **TWARDA** | STOP etapu → orchestrator-checkpoint |
| 2 — progi ilościowe (P2) | ≥5 norm / ≥3 wyróżnione; ≥3 kotwice per teza; ≥3 orzecz./kotwicę | KRYTYCZNA | Retry (uzupełnienie pokrycia) |
| **3 — prowenancja (R3)** | każdy cytat = wywołanie bazy LEX (1:1 + pinpoint) | **BLOKUJĄCA** | STOP eksportu |
| 7 — spójność grafu | poprawność hierarchia_pozycja per reżim (R7); spójność kotwic | Wysoka | Retry |
| 8 — wierność cytatu | most argumentacyjny (P5): WSKAZUJE NORMĘ + POPIERA AUTORYTETEM | Wysoka | Retry |

> **Bramka 0** sprawdzana wewnętrznie w M0/M1/M4 (nie jest osobną bramką końcową, lecz
> twardym warunkiem). Po **3× FAIL** na bramce krytycznej/blokującej → **takeover
> chirurgiczny (R2)** → STAN 2 (orchestrator-za-agenta, flaga UX).

---

## Wejście / Wyjście (skrót)

| Kierunek | Zawartość |
|---|---|
| WE (bieg bazowy) | `vault.akta` (W2, hipotezy), `vault.case` (reżim, zdarzenie.data, terminy) |
| WY (bieg bazowy) | `vault.ratio`: podstawy_prawne · orzecznictwo · zgodnosc_konst · subsumpcja · argumentacja_niezbo · kandydaci_linia |
| WE (delta) | `vault.ratio` (poprzedni wynik) + opis_zapalnika + sprawa_diff |
| WY (delta) | `vault.ratio_delta`: kwalifikacja (5 trybów) + sekcje zmienione |

Szczegółowy schemat: [`vault-schema.md`](vault-schema.md).

---

## Powiązania

- Kontrakt etapu: [`../../contracts/danaco-contract-ratio.md`](../../contracts/danaco-contract-ratio.md)
- Definicja agenta: [`agent.md`](agent.md)
- Moduły: [`modules/`](modules/) (M0–M5)
- Schemat vault: [`vault-schema.md`](vault-schema.md)
- Learning: [`learning/`](learning/) (8 dokumentów edukacyjnych)
- Poprzedni etap: `../akta/SKILL.md` (czyta: `vault.akta`)
- Źródło reżimu/terminów: `../case/SKILL.md` (`vault.case`)
- Następny etap: `../strategia/SKILL.md` (czyta: `kandydaci_linia`)
- Delta: `../delta/twardy-warunek-akt.md` · `../delta/sad-jako-adwersarz.md`
- Master: `../../contracts/danaco-contract-orchestrator.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
