---
name: danaco-diagnostic-contract
description: >-
  Kontrakt wywołania komponentu danaco-diagnostic — silnik deep analysis w
  modułach danaco-mod-rekonstrukcja (M3) i danaco-mod-dekompozycja (M4, BLOK A)
  etapu danaco-akta. Przekształca materiał akt w wiedzę o sprawie: rekonstrukcja
  3-warstwowa (chronologia, mapa faktów, analiza) oraz 6-wymiarowa dekompozycja
  narracji przeciwnika (P4 v7); zasila silnik hipotezy obalającej. Zasila bramki
  2 (KRYTYCZNA) i 7. Agent wykonujący: danaco-agent-akta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — `danaco-diagnostic`

> Kontrakt wywołania komponentu (alias `contract`). Pełna metodyka: [`SKILL.md`](SKILL.md).
> Kontrakt dualny agenta etapu: [`../../../contracts/danaco-contract-akta.md`](../../../contracts/danaco-contract-akta.md).

## Identyfikator kanonalny

`danaco-diagnostic`

## Rola

Silnik deep analysis: rekonstrukcja 3-warstwowa (M3) + 6-wymiarowa dekompozycja
narracji przeciwnika (M4, BLOK A, P4 v7). Wyznacza najsłabszy punkt; dostarcza
materiał silnikowi hipotezy obalającej (BLOK B, `danaco-tool-korelacje`).

## Etap i moduł

Etap: `danaco-akta` · Moduły: `danaco-mod-rekonstrukcja` (M3) i
`danaco-mod-dekompozycja` (M4, BLOK A). M3 ‖ M4, scalenie na grafie sprawy.

## Warunek aktywacji (bieg bazowy / delta)

```
bazowy : ZAWSZE — serce etapu (bez rekonstrukcji subsumpcja na piasku).
delta  : ZAWSZE — weryfikacja W1/W2/W3 + profilu narracyjnego wobec nowych dokumentów;
         KLASA C: aparat 6-wymiarowy na uzasadnieniu wyroku (sąd = adwersarz).
```

## Kontrakt I/O

**Wejście:**
```
M3: index_dokumentow[] + treść (danaco-tools) + streszczenia[] (danaco-streszczenia)
M4: narracja przeciwnika (twierdzenia z pinpointem) + W2 (z M3)
    niespojnosci[] (danaco-compas) — sygnał wstępny
```

**Wyjście:**
```
M3: rekonstrukcja_warstwy = {W1_chronologia[], W2_mapa_faktow[], W3_argumentacja}
M4: dekompozycja_narracji  = {6 wymiarów z parami eksponuje/przemilcza, najslabszy_punkt}
graf: danaco-tool-sprawa-podgraf (węzły faktów + narracji)
```

## Narzędzia (kontrakt wywołania)

`danaco-tool-diagnostic` (silnik) · `danaco-tool-sprawa-podgraf` (WRITE graf) ·
`danaco-tool-gate-audyt` (bramki 2, 7). Wyjście M4 → `danaco-tool-korelacje` (BLOK B).

## Bramki per-modułowe

| Bramka | Warunek | Przy FAIL | POMINIĘTA |
|---|---|---|---|
| 2 | Pokrycie + pinpoint: progi P2 (≥30/15/5/18/3); ≥3 pary na wymiar; ≥3 sprzeczności BLOK B; ≥2 dowody obciążające per hipoteza z pinpointem | STOP / retry agenta (max 2×); po 3× FAIL → takeover chirurgiczny (R2), STAN 2 | NIE (KRYTYCZNA) |
| 7 | Spójność grafu faktów + narracji: brak węzłów wiszących; węzły hipotez powiązane z W2; korelacje BLOK B zakotwiczone w grafie | Retry agenta; adnotacja w `danaco-log`; jeśli po retry nadal FAIL → eskalacja orchestratorowi | Wysoka |

## Zależności

```
WCZEŚNIEJ: danaco-tools (materiał) · danaco-streszczenia (M2) · danaco-compas (niespójności)
PO        : danaco-tool-korelacje (BLOK B, silnik hipotezy P1) ← najslabszy_punkt + dekompozycja
            danaco-proof (M6) ← W2
            danaco-subsumpcja (etap ratio) ← W2 / kotwica
            danaco-strategia (armata) ← najslabszy_punkt
```

## Błędy (kody i obsługa)

| Kod | Przyczyna | Obsługa |
|---|---|---|
| `E_DIAGNOSTIC_001` | Brak narracji przeciwnika (pismo jednostronne) | Analiza BLOK A ograniczona do dostępnych wymiarów (min. FAKTYCZNY + DOWODOWY + CHRONOLOGICZNY); adnotacja `NARRACJA_NIEKOMPLETNA` w raporcie; BLOK B może generować hipotezy z materiału jednostronnego — oznaczone `JEDNOSTRONNE` |
| `E_DIAGNOSTIC_002` | Twierdzenia bez pinpointu (R3) | Wymiar niefalsyfikowalny → status `WYMIAR_NIEFALSYFIKOWALNY`; niedopuszczalny do armaty/zarzutu; wymiar pomijany w BLOK B; rejestracja w `danaco-log` z listą brakujących pinpointów |
| `E_DIAGNOSTIC_003` | Niespójność węzła narracji z mapą faktów W2 (cross-check M3↔M4) | Status `NIESPOJNOSC_NARRACJA_W2` → trigger bramki 7; jeśli niespójność krytyczna (obalenie faktu udowodnionego) → dodatkowo blokada bramki 2; korekta W2 przed dalszym przetwarzaniem |
| `E_DIAGNOSTIC_004` | Fakt w W2 bez dowodu | `FAKT_NIEUDOWODNIONY` → fakt nie wchodzi do W2 (blokada bramki 2); przekazany do M6 jako luka dowodowa do zamknięcia wnioskiem dowodowym |
| `E_DIAGNOSTIC_005` | M3 nie ukończyło rekonstrukcji przed startem M4 (deadlock równoległy) | Wstrzymanie BLOK A i BLOK B M4 do momentu dostępności W2 z M3; jeśli timeout > konfigurowalny próg → eskalacja do orchestratora (R2); adnotacja `M4_WSTRZYMANY_NA_W2` |
| `E_DIAGNOSTIC_006` | Klasa C (delta) — brak uzasadnienia wyroku przy zapalnikach „niekorzystne rozstrzygnięcie" | Adnotacja `BRAK_UZASADNIENIA_KLASA_C`; aparat 6-wymiarowy zastosowany do sentencji + protokołu rozprawy (zakres ograniczony); wynik oznaczony `NIEPELNY_KLASA_C`; zalecenie uzyskania uzasadnienia przed finalnym raportem |
| `E_DIAGNOSTIC_007` | Brak narracji przeciwnika ORAZ klasa C jednocześnie (podwójny brak materiału adwersaryjnego) | Tryb awaryjny: BLOK A tylko na materiale sądu (uzasadnienie wyroku jako jedyna narracja adwersaryjna); BLOK B zawieszony (`BRAK_MATERIALU_ADWERSARYJNEGO`); wynik flagi `TRYB_MINIMALNY`; eskalacja do orchestratora |
| `E_DIAGNOSTIC_008` | Streszczenia M2 = TBD-01 (brak) przy wywołaniu delta | Pominięcie filtra relacyjnego; powrót do akt zawsze KROK 1 (pełne przetworzenie); adnotacja `BRAK_STRESZCZEN_M2` w vault-delta |
| `E_DIAGNOSTIC_009` | Wzorzec sprzeczności BLOK B nieidentyfikowalny (< 3 sprzeczności) | Bramka 2 FAIL na pokryciu hipotez; retry agenta (max 2×); po 3× FAIL → takeover chirurgiczny (R2); adnotacja `HIPOTEZA_NIEIDENTYFIKOWALNA` |

## Kontrakt delta (wywołanie `delta`)

```
KROK 0 (obowiązkowy przed jakimkolwiek działaniem):
    1. READ danaco-vault (sekcja: akta) — poprzedni wynik bazowy
    2. READ opis_zapalnika + klasa_zapalnika + cel_adwersaryjny z promptu orchestratora
    3. TEST twardego warunku powrotu do akt (trójstanowy):
           FALSE     → filtr relacyjny; przetwarzanie tylko zmienionych sekcji
           UNCERTAIN → częściowy powrót do akt (sekcje dotknięte zapalnikiem)
           TRUE      → pełny powrót do akt (KROK 1); pełna rekonstrukcja M3 + M4
       UWAGA: IF streszczenia_M2 = TBD-01 (brak) → zawsze TRUE → KROK 1
              (E_DIAGNOSTIC_008)

KLASA C (zapalnik = niekorzystne rozstrzygnięcie sądu):
    → aparat 6-wymiarowy (BLOK A) zastosowany do uzasadnienia wyroku
    → podmiot analizy = SĄD (nieformalny adwersarz)
    → per wymiar: co sąd ustalił / czego nie ustalił / co pominął
    → wynik: błędy, sprzeczności, uchybienia sądu → fundament zarzutów zaskarżeniowych
    → jeśli brak uzasadnienia: E_DIAGNOSTIC_006 (tryb ograniczony)
    → jeśli brak uzasadnienia + brak narracji przeciwnika: E_DIAGNOSTIC_007 (tryb minimalny)

KWALIFIKACJA WYNIKU DELTA:
    UTRZYMAJ    → akta niezmienione, narracja bez nowych danych → log bez zmian vault
    KORYGUJ     → sekcja wymaga aktualizacji → zmiana sekcji + wyjaśnienie
    UZUPEŁNIJ   → nowe dokumenty → append (streszczenia + rekonstrukcja + narracja)
    DODATKOWY   → nowy byt (np. analiza wyroku klasa C) → vault.akta_dodatkowy
    WYCOFANIE   → materiał obala fundament linii → UTRZYMAJ oryginał + STOP + eskalacja (R5)

VAULT DELTA: danaco-agent-vault-delta — WRITE, nowy per sesja; NIE nadpisuje vaultu bazowego.
```

## Zasady specyficzne

- Para adwersaryjna obowiązkowa w każdym wymiarze (P4 v7).
- R3 pinpoint dla każdego twierdzenia przeciwnika i każdego wymiaru.
- Granica: diagnostyka = materiał; hipotezę P1 buduje `danaco-tool-korelacje`.
- Klasa C: aparat 6-wym. na uzasadnieniu wyroku (sąd = nieformalny adwersarz).
- M3 i M4 równoległe: M4 nie startuje BLOK B bez dostępności W2 z M3 (E_DIAGNOSTIC_005).
- Twardy warunek akt (delta) jest trójstanowy: FALSE / UNCERTAIN / TRUE — UNCERTAIN oznacza powrót częściowy, nie pełny.

## Zakazy

- Wymiar bez pary adwersaryjnej.
- Twierdzenie przeciwnika bez pinpointu.
- Formułowanie hipotezy niewiarygodności w diagnostyce (rola korelacji BLOK B).
- Fakt w W2 bez dowodu.
- Start BLOK B (korelacje) przed zakończeniem rekonstrukcji W2 przez M3.
- Nadpisywanie vaultu bazowego wynikiem delta.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
