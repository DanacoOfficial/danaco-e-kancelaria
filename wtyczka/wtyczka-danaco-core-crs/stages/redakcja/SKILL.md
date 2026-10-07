---
name: danaco-redakcja
description: >-
  Szósty i ostatni etap pipeline (case → akta → ratio → strategia → sad → redakcja), uruchamiany po PASS sadu (BRONI SIĘ) lub 3×FAIL z PRZEPUŚĆ. Przemienia cały dorobek sprawy (reżim, fakty, subsumpcja, linia przetestowana w sadzie) w gotowe pismo procesowe — PDF na papierze brandowym operatora. Moduły: M1 brief, M2 język, M3 zarzuty, M4 zabezpieczenie, M5 generowanie pisma (studio tu), M6 doręczenia. Bramki: 1, 2, 4, 5, 6, 8; po M5 jedyny pełny re-audyt DanacoGate 0–9. Wynik: PDF i vault.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-REDAKCJA

> Kontrakt: [`contracts/danaco-contract-redakcja.md`](../../contracts/danaco-contract-redakcja.md)
> Agent: [`agent.md`](agent.md) · Audyt finalny: [`audit-final.md`](audit-final.md) · Vault: [`vault-schema.md`](vault-schema.md)

> ### ⚠ Brama wejścia (obowiązkowa)
> Tego etapu **nie uruchamia się wprost**. Pracę kieruje tu **orchestrator** po przejściu
> bramki konfrontacji sad (`BRONI SIĘ`) **lub** po `3×FAIL z PRZEPUŚĆ` (checkpoint operatora).
> Jeśli istnieje kontekst sprawy (`danaco-index` aktywny) i ktoś wywoła etap bezpośrednio —
> najpierw `danaco-tool-orchestrator-router` → `danaco-tool-sprawa-projekcja` → delegacja.
> Pytanie poza sprawą = zwięzła odpowiedź w czacie, bez rejestru i audytu.

---

## Cel etapu

Redakcja **scala** dorobek wszystkich poprzednich etapów (case/akta/ratio/strategia/sad),
**przekuwa go w pełny wywód prawniczy najwyższego rejestru** (most argumentacyjny P5 + eliminacja
hedgingu) i **przepuszcza przez pełny re-audyt DanacoGate 0–9** — produkując **jedno pismo procesowe**
(PDF na papierze brandowym operatora) zdolne wywołać skutek procesowy. Redakcja nie wymyśla
argumentów od nowa; jest **bramą wyjściową** systemu, w której jakość prawnicza staje się
jakością tekstu.

> ### 🔑 ZASADA NACZELNA ETAPU — wejście jest schematyczne, wyjście jest prozą
>
> Poprzednie etapy (case → akta → ratio → strategia → sad) zapisują do vault materiał **GENERYCZNY
> i SCHEMATYCZNY**: kotwice 5-elementowe, hipotezy P1, tezy linii wiodącej, pinpointy dowodowe,
> rankingi orzeczeń, werdykty sadu. To zapis **telegraficzny — dane robocze, nie pismo**. Tak ma być:
> wcześniejsze etapy mają być szybkie, mierzalne i audytowalne, a nie ładne.
>
> **RDZEŃ redakcji = PRZEBUDOWA tego materiału w PEŁNE AKAPITY WYWODU PRAWNICZEGO** — rzeczywistą
> prozę pisma procesowego spełniającą wzorce sądowe. Każda istotna teza, kotwica i hipoteza z vault
> ma zostać **rozpisana w akapit z domkniętym mostem** (norma → fakt → dowód → kwalifikacja → skutek),
> w rejestrze elitarnym standardu **Danaco Core CRS — Legal Style**. Redakcja czyta vault przez
> `danaco-tool-sprawa-odczytaj` / `danaco-tool-sprawa-projekcja` i **transformuje**, a nie kopiuje.
>
> **Twardy warunek wyjścia (bramka 6):** zero surowych wypunktowań w uzasadnieniu — żadnej kotwicy,
> listy ani fragmentu telegramu w treści pisma. Wszystko rozpisane w prozę. Silnik transformacji:
> [`modules/danaco-mod-jezyk.md`](modules/danaco-mod-jezyk.md) (8 zasad Legal Style + worked example
> przed/po).

**Trzy cechy konstytutywne** (z kontraktu sekcja 0):
1. **`danaco-tool-studio-analiza` WYŁĄCZNIE tutaj (M5)** — finalna synteza prawna scala
   wszystkie sekcje vault w jedną narrację pisma; w żadnym innym etapie ani module.
2. **Most argumentacyjny (P5) — dwa człony**: `WSKAZUJE NORMĘ` + `POPIERA AUTORYTETEM`,
   każdy sprzężony z bramką 8 (norma i orzeczenie EXACTE z bazy LEX 1:1).
3. **Finał DanacoGate 0–9 (po M5)** — jedyne miejsce pełnego re-audytu; wynik:
   DOPUSZCZONE / DO POPRAWY / ZABLOKOWANE. **Zasada czystości: PDF czysty ALBO nieobecny —
   NIGDY z błędami.**

> **Dlaczego forma jest częścią treści.** Pismo procesowe jest **aktem performatywnym** —
> nie opisuje rzeczywistości, lecz ją *zmienia* (bieg terminów, zawisłość sporu, obowiązek
> odpowiedzi). Polski formalizm jest bezlitosny: pismo bez wymaganych elementów (art. 126 KPC),
> po terminie (art. 167 KPC), bez opłaty (art. 130² KPC) jest **bezskuteczne** niezależnie od
> jakości argumentacji. Hierarchia: **najpierw dopuszczalność (bramki 0,1,2 KRYTYCZNE), potem
> siła.**

---

## Pozycja w pipeline

```
case → akta → ratio → strategia ⇄ sad → ┌──────────────┐
                                         │  REDAKCJA  ●  │  ← TY (6/6, ostatni)
                                         └──────┬───────┘
                                                ▼
                              KANAŁ 1: PDF brandowy → operator
                              KANAŁ 2: vault + index + log → Danaco HUB
```

Wejście: PASS sad (`BRONI SIĘ`) lub `3×FAIL — PRZEPUŚĆ`. Wyjście: pismo procesowe (STAN 1
autor=agent / STAN 2 orchestrator-za-agenta) lub error terminalny (STAN 3).

---

## Wywołanie bazowe — kiedy i co agent robi

**Warunek wejścia (twardy):**
```
( proof_przejscia_PASS  z vault-sad )  OR  ( flag "3×FAIL — PRZEPUŚĆ" + checkpoint operatora )
AND  brief M1 zatwierdzony (danaco-tool-hub-brief)   ← bez tego agent NIE generuje pisma
```

**Sekwencja modułów (SEKWENCYJNA — M1→M6):**

```
M1 brief ─▶ M2 język ─▶ [M3 zarzuty*] ─▶ [M4 zabezpieczenie*] ─▶ M5 pismo ─▶ M6 doręczenia
   │           │             │                  │                    │            │
 Gate 4     Gate 6        Gate 5*           Gate 1,2*           Gate 4,6,8      Gate 1
(operator)                                                          │
                                                                    ▼
                                          ══ FINAŁ DanacoGate 0–9 (po M5, przed eksportem) ══
                                             DOPUSZCZONE / DO POPRAWY / ZABLOKOWANE
  * moduł / bramka WARUNKOWA — POMINIĘTA z jawną adnotacją gdy nieaktywowany (NIE symuluje PASS)
```

| Moduł | Co produkuje | Bramki | Warunek |
|---|---|---|---|
| [M1 brief](modules/danaco-mod-brief.md) | 11 elementów + zatwierdzenie operatora | 4 | ZAWSZE |
| [M2 język](modules/danaco-mod-jezyk.md) | most argumentacyjny P5 + tekst ELITARNY | 6 | ZAWSZE |
| [M3 zarzuty](modules/danaco-mod-zarzuty.md) | zarzuty 3-elem. + macierz reżim×podstawa | 5 | jeśli środek zaskarżenia |
| [M4 zabezpieczenie](modules/danaco-mod-zabezpieczenie.md) | wniosek art. 730¹ KPC | 1, 2 | jeśli przesłanki |
| [M5 pismo](modules/danaco-mod-pismo.md) | DOCX A–G/A–D → PDF (studio TU) | 4, 6, 8 | ZAWSZE |
| [M6 doręczenia](modules/danaco-mod-doreczenia.md) | kanał + checklist + rejestracja terminu | 1 | ZAWSZE |

---

## Wywołanie delta — kiedy i co agent weryfikuje

Orchestrator wywołuje `delta` z opisem **zapalnika** (OTWARTY — klasy A–E to przykłady, nie taksonomia).

**KROK 0 — OBOWIĄZKOWY (przed jakimkolwiek modułem):**
```
1. READ danaco-vault (sekcja redakcja) — poprzedni wynik agenta
2. READ wyniki poprzednich etapów delta (danaco-agent-vault-delta)
3. IDENTYFIKACJA wymaganego pisma (zapalnik OTWARTY):
   NOWY DOKUMENT (A/B):  odpowiedź na pismo / stanowisko / wniosek
   WYROK NIEKORZYSTNY (C): apelacja / skarga kasacyjna / skarga do WSA
   POSTANOWIENIE:          zażalenie / wniosek o zmianę zarządzenia
   STAGNACJA (E):          skarga na przewlekłość / ponaglenie (art. 37 KPA)
   WĄTEK RÓWNOLEGŁY (D):   pismo per wątek (jeśli wymagane)
4. TWARDY WARUNEK POWROTU DO AKT (R6): jeśli zapalnik wprowadza okoliczność
   o źródle w aktach, dotykającą treści przyszłego pisma (filtr relacyjny TRUE)
   → obligatoryjny powrót do akt (pdf-tekst + ocr + ponowna analiza) PRZED redakcją.
   Decyzja TWARDA (if/then), nie uznaniowa.
```

**Zadania delta:** pełny pipeline redakcji per typ pisma (M1→M6 + finał DanacoGate 0–9 jak w biegu bazowym).
Orchestrator decyduje o trybie na podstawie wyników wcześniejszych etapów delta. **Wynik delta — 5
trybów kanonu** (G-2; mapowanie na produkt redakcji):

| Tryb | Warunek (redakcja) | Produkt |
|---|---|---|
| `UTRZYMAJ` | Nowe okoliczności **nie wymagają pisma** | Brak artefaktu PDF; wpis w danaco-log „delta analityczna — pismo niewymagane po [zapalnik]" |
| `KORYGUJ` | Istniejące pismo wymaga poprawki (zmieniona teza/podstawa z ratio/strategia-delta) | Korekta istniejącego pisma; nowa wersja, poprzednia archiwizowana |
| `UZUPEŁNIJ` | Pismo trzyma się, materiał rozszerzony (nowe orzecznictwo/argument) | Uzupełnienie pisma (append) w tym samym wątku |
| `DODATKOWY` | Nowy byt procesowy obok istniejącego (klasa C/D/E — apelacja / zażalenie / skarga / pismo per wątek równoległy) | **Nowe pismo** per zapalnik; oryginał I instancji bez zmian (pełny pipeline M1→M6 + finał 0–9) |
| `WYCOFANIE` (R5) | Linia upadła; warunki kumulatywne spełnione i **decyzja klienta po eskalacji** | **Pismo o cofnięcie pozwu / środka zaskarżenia** (art. 203 §1/§2/§3 KPC); generowane WYŁĄCZNIE po zwrotnej decyzji mocodawcy |

Szczegóły trybów: [`stages/delta/zasada-delta.md`](../delta/zasada-delta.md). WYCOFANIE: pismo cofnięcia
NIGDY nie powstaje automatycznie — wymaga `danaco-tool-orchestrator-checkpoint` → decyzja klienta
(patrz [`../delta/zasada-delta.md`](../delta/zasada-delta.md), [`../delta/vault-schema.md`](../delta/vault-schema.md) §5).

---

## Segregacja uprawnień

```
READ:  danaco-vault / danaco-index / danaco-log (VPS) — wszystkie sekcje
       (kluczowe: strategia.linia_wiodaca, ratio.subsumpcja+orzecznictwo,
        akta.mapa_dowodowa, case.strony+reżim+terminy, sad.werdykt)
WRITE: danaco-agent-vault (sekcja: redakcja) — sekcje per moduł        [bazowe]
       danaco-agent-vault-delta (sekcja: redakcja per sesja)            [delta]
BRAK:  danaco-agent-vault (inne etapy)
       danaco-vault / danaco-index / danaco-log = WRITE wyłącznie orchestrator
studio_analiza_prawna: TAK — WYŁĄCZNIE redakcja M5 (naruszenie poza M5 = bezwzględne)
```

---

## Bramki jakości (per moduł)

| Bramka | Warunek | Waga | Gdy FAIL |
|---|---|---|---|
| **1** | Terminy: deadline złożenia + termin doręczenia nieprzekroczone | KRYTYCZNA | STOP eksportu |
| **2** | Pokrycie dowodowe: każda teza → dowód → pinpoint | KRYTYCZNA | STOP eksportu |
| **4** | Formalia + zgodność z briefem (11 elem.) | Wysoka | retry agenta |
| **5\*** | Zarzuty: format 3-elem. + cytat z zaskarżonego + pinpoint (R3) | KRYTYCZNA/Wysoka | retry/STOP — POMINIĘTA jeśli nie zaskarżenie |
| **6** | Warstwa językowa + most argumentacyjny (WSKAZUJE+POPIERA, ≥ EKSPERT) | Średnia/BLOKUJĄCA | retry/blokada |
| **8** | Wierność cytatu: norma i orzeczenie 1:1 z bazy LEX | Wysoka | retry agenta |

**Po M5 — pełny re-audyt 0–9** (jedyne miejsce): patrz [`audit-final.md`](audit-final.md).

> **Zasada POMINIĘTA:** bramka bez danych = status `POMINIĘTA` + jawna adnotacja przyczyny;
> NIGDY nie symuluje PASS. `POMINIĘTA × bramka KRYTYCZNA` = flaga dla operatora.

---

## Reguła 3-strike (takeover chirurgiczny — R2)

Po **3×FAIL** w obrębie jednego modułu/sekcji orchestrator przejmuje **CHIRURGICZNIE** — wyłącznie
to ognisko (nie cały etap). Korzysta z dossier wszystkich 3 prób (dobre fragmenty poza ogniskiem =
`UTRZYMAJ`). Bramki **3 i 8 = KRYTYCZNE STOP** w trybie takeover (bez retry). Wynik = **STAN 2**
(flaga UX: `wykonał: danaco_orchestrator`). Brak dalszej pętli — ognisko zamknięte po takeover.

---

## Powiązania

- Kontrakt: [`contracts/danaco-contract-redakcja.md`](../../contracts/danaco-contract-redakcja.md)
- Poprzedni etap: [`contracts/danaco-contract-sad.md`](../../contracts/danaco-contract-sad.md) — dostarcza `proof_przejscia_PASS`
- Master (finał Gate, kanały, eksport): [`contracts/danaco-contract-orchestrator.md`](../../contracts/danaco-contract-orchestrator.md)
- Delta: [`stages/delta/zasada-delta.md`](../delta/zasada-delta.md), [`stages/delta/twardy-warunek-akt.md`](../delta/twardy-warunek-akt.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
