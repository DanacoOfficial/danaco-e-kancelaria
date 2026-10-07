---
name: danaco-event
user-invocable: false
description: >-
  Warunkowy komponent etapu delta w pipeline Danaco Core CRS — mechanizm izolacji wątku wpadkowego w toku sprawy: zażalenie incydentalne (art. 394 KPC), wniosek wpadkowy, skarga formalna, spór o właściwość (art. 200 KPC), wyłączenie sędziego (art. 49 KPC). Zawiązuje podsprawę dziedziczącą kontekst sprawy głównej (READ-ONLY) i prowadzi ją odrębnym, lekkim mini-pipeline z izolowanym sub-vaultem, by ustalenia wątku nie zanieczyściły sprawy głównej. Bramki 1 (termin) i 3 (prowenancja), KRYTYCZNE.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-event

> Etap: danaco-delta | Grupa: delta-group | Kanon: v1.4 + v3
> Powiązania: [`contract.md`](contract.md) · [`../../../stages/delta/conditional-modules/danaco-mod-delta-incydent.md`](../../../stages/delta/conditional-modules/danaco-mod-delta-incydent.md) · [`../../../stages/delta/conditional-modules/danaco-mod-delta-zabezpieczenie.md`](../../../stages/delta/conditional-modules/danaco-mod-delta-zabezpieczenie.md) · [`../danaco-update/SKILL.md`](../danaco-update/SKILL.md) · [`../danaco-egzekucja/SKILL.md`](../danaco-egzekucja/SKILL.md)

---

## Identyfikator kanonalny

`danaco-event`

---

## Rola

Komponent zawiązuje i prowadzi **wątek wpadkowy (incydentalny)** jako odrębną podsprawę dziedziczącą kontekst sprawy głównej, z izolowanym zapisem (sub-vault), tak aby zdarzenie poboczne dostało własną, lekką analizę i pismo bez ingerencji w główną linię sporu.

W toku każdej sprawy obok głównego sporu wyrastają kwestie incydentalne, które trzeba rozstrzygnąć „obok": zażalenie na postanowienie wpadkowe, wniosek o wyłączenie sędziego, spór o właściwość, skarga formalna. Prowadzenie ich „w jednym worku" ze sprawą główną grozi pomieszaniem ustaleń i zatruciem stanu vault. `danaco-event` jest mechanizmem izolacji: pełny kontekst, osobny strumień.

---

## Etap i moduł

Etap: `danaco-delta` | Moduł: `danaco-mod-delta-incydent` (mini-pipeline)
Moduły powiązane: `danaco-mod-delta-zabezpieczenie` (gdy wątek = nowy wniosek o zabezpieczenie), `danaco-mod-delta-terminy` (gdy wątek niesie termin zawity — np. tydzień na zażalenie).

> Kategoria: OSOBNA — moduł warunkowy if/then, NIE część re-runu case→redakcja. Mini-pipeline jest lekki i punktowy; NIE zastępuje pełnego re-runu sprawy głównej (tym zajmuje się `danaco-update`).

---

## Warunek aktywacji

**WARUNKOWY (if/then) — niezależny od re-runu, może biec OBOK niego.**

```
IF wątek_incydentalny = TRUE
   (zażalenie incydentalne art. 394 KPC / wniosek wpadkowy /
    skarga formalna / spór o właściwość art. 200 KPC / wyłączenie sędziego art. 49 KPC)
THEN run danaco-event (mini-pipeline danaco-mod-delta-incydent)
```

| Wywołanie | Status |
|---|---|
| **bazowe** (nowa sprawa) | ❌ (bieg bazowy buduje sprawę główną; incydenty to zdarzenia w toku) |
| **delta** | ✅ WARUNKOWY — gdy zapalnik = zdarzenie wpadkowe |

---

## Wywołanie

Brama wejścia obowiązkowa: orchestrator najpierw `danaco-tool-orchestrator-router` → `danaco-tool-sprawa-projekcja` → delegacja. Agent nie uruchamia komponentu wprost.

```
orchestrator → danaco-event (mini-pipeline)
  przekazuje:
    zdarzenie_incydentalne : opis (typ wątku)
    kontekst_glowny        : READ-ONLY z danaco-tool-sprawa-projekcja
    termin                 : jeśli wątek terminowy (np. zażalenie)
```

Mini-pipeline (lekki, 5 kroków):
```
1. Izolacja wątku        → ustalenie przedmiotu incydentu (art. 49/200/394 KPC itp.)
2. Mini-ratio            → podstawa prawna + kotwica SKRÓCONA (norma/fakt/skutek)
3. Mini-strategia        → czy warto podnosić (koszt/korzyść; ryzyko zwłoki głównej sprawy)
4. Mini-redakcja         → pismo wpadkowe (zażalenie / wniosek / skarga formalna)
5. Zapis do SUB-VAULT    → danaco-tool-sprawa-dodaj-podgraf (podsprawa dziedzicząca kontekst)
```

---

## Wejście / Wyjście

### Wejście
| Pole | Typ | Źródło |
|---|---|---|
| `zdarzenie_incydentalne` | string (opis + typ) | orchestrator |
| `kontekst_glowny` | JSON (read-only) | `danaco-tool-sprawa-projekcja` |
| `termin` | data + długość | z dokumentu zapalnika (gdy zażalenie) |

### Wyjście
SUB-VAULT (pod-sprawa, ODRĘBNA od vault głównego): `danaco-agent-vault-watpliwosc`
```json
{
  "watek_wpadkowy": {
    "przedmiot_incydentu": "wyłączenie sędziego (art. 49 KPC)",
    "podstawa": {"akt": "KPC", "art": "49", "cytat_1:1": "..."},
    "mini_strategia": {"podnosic": true, "ryzyko_zwloki": "niskie"},
    "pismo_wpadkowe": "wniosek o wyłączenie sędziego",
    "dziedziczenie": {"sprawa_glowna": "<sygn>", "strony": "...", "fakty": "..."}
  }
}
```
KANAŁ 1 (PDF): pismo wpadkowe. KANAŁ 2: wpis do `danaco-index` (podsprawa) + `danaco-log`.

### Zależności
- `danaco-tool-sprawa-projekcja` (read główny), `danaco-tool-sprawa-dodaj-podgraf` (sub-vault), `danaco-tool-lex-pakiet` (podstawy 1:1), `danaco-tool-studio-draft` (pismo).
- Komponenty: `danaco-subsumpcja` (mini-kotwica), `danaco-studio` (redakcja pisma), `danaco-terminy` (termin zażalenia).

---

## Zasady specyficzne

### A. Dziedziczenie + izolacja (reguła naczelna)
- Podsprawa **dziedziczy** ze sprawy głównej to, co wspólne: fakty, strony, ustalenia (odczyt grafu w trybie READ-ONLY).
- Podsprawa jest **odizolowana**: jej zapis NIE zanieczyszcza projekcji sprawy głównej. Sub-vault ≠ vault główny.
- Skutek: kilka wątków biegnie równolegle, żaden nie miesza się z głównym tokiem ani z innymi.

### B. Lekkość mini-pipeline
Incydent NIE wymaga pełnej maszynerii sprawy głównej. Kotwica skrócona (norma/fakt/skutek — 3 elementy zamiast pełnej 5-elementowej), strategia jednowątkowa (podnosić / nie podnosić). Mini-pipeline to świadomie odchudzony tor.

### C. Skierowanie wg charakteru wątku
| Charakter wątku | Kieruj do |
|---|---|
| zażaleniowy (art. 394 KPC) | `danaco-zarzuty` + `danaco-studio` |
| egzekucyjny | `danaco-egzekucja` / `danaco-reach` |
| zabezpieczający | `danaco-zabezpieczenie` (`danaco-mod-delta-zabezpieczenie`) |
| wnioskowy / spór o właściwość | `danaco-subsumpcja` (mini) + `danaco-studio` |

### D. Reguły brzegowe i pułapki
- **Termin zawity przede wszystkim.** Zażalenie = tydzień (art. 394 §2 KPC) — termin obliczyć i zarejestrować NATYCHMIAST (bramka 1, KRYTYCZNA). Uchybienie = utrata czynności.
- **Sub-vault nie nadpisuje głównego.** Naruszenie izolacji = błąd architektoniczny (regresja stanu głównego).
- **Pułapka usamodzielnienia.** Jeśli wątek incydentalny urasta do równoległego postępowania → PRZEKWALIFIKUJ na zapalnik klasy D (re-run delta `danaco-update`, tryb DODATKOWY poziomy). Wtedy to już nie incydent, lecz nowy front.
- **Prowenancja (bramka 3).** Przepisy incydentu cytowane 1:1 z LEX, z pinpointem — KRYTYCZNA, nie do pominięcia.

### E. Bramki
Bramka **1** (terminy — rejestracja terminu zażalenia, KRYTYCZNA), bramka **3** (prowenancja, KRYTYCZNA). Pozostałe bramki właściwe charakterowi wątku (np. dla egzekucyjnego — jak w `danaco-egzekucja`).

---

## Metodyka (learning) — jak myśleć jak prawnik prowadzący kilka nurtów naraz

**Wzorzec rozumowania.** Doświadczony pełnomocnik wie, że sprawa to nie jedna linia, lecz drzewo. Wpadkowe zażalenie, spór o właściwość, wniosek o wyłączenie sędziego — każde z nich ma własny zegar i własną logikę, ale czerpie z tego samego stanu faktycznego. Sztuka polega na tym, by prowadzić je równolegle, nie myląc ustaleń.

**Przykład (izolacja ratuje stan).** Składamy wniosek o wyłączenie sędziego. W mini-ratio ustalamy podstawę (art. 49 KPC — okoliczność wywołująca wątpliwość co do bezstronności) na tle faktów głównych, ale zapis idzie do sub-vaultu. Gdyby trafił do vaultu głównego, „zatrułby" projekcję sprawy o ocenę bezstronności sędziego, która nie ma nic wspólnego z meritum sporu.

**Kontrprzykład (czego NIE robić).** Potraktowanie zażalenia incydentalnego pełnym pipeline case→redakcja od zera. To przerost formy: incydent nie potrzebuje pełnej subsumpcji ani analizy adwersaryjnej przeciwnika — potrzebuje szybkiej, celnej podstawy i pisma w terminie tygodnia.

**Kiedy incydent przestaje być incydentem.** Granica jest płynna. Wniosek wpadkowy, który zaczyna generować własne postępowanie z własnym przedmiotem (np. odrębny spór, który się usamodzielnia), trzeba w porę przekwalifikować na pełnoprawny wątek równoległy (klasa D). Prawnik czujny rozpoznaje moment, w którym „boczny nurt" staje się drugą rzeką.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
