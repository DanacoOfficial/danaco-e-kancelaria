---
name: zapalnik
description: >-
  Ustanawia zasadę otwartego, nieenumeratywnego zapalnika delty: orchestrator nie klasyfikuje
  zdarzenia do zamkniętej listy, lecz rozpoznaje je z opisu sytuacji i zawsze uruchamia pełny
  re-run pipeline (case→akta→ratio→strategia→sąd→redakcja). Zawiera nieenumeratywne przykłady
  zdarzeń (nowe dokumenty, niekorzystne rozstrzygnięcia, wątki równoległe, stagnację procesową),
  klasyfikację A–E jako parametr fokusu oraz kontrprzykłady błędnego zawężania reakcji do jednego etapu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Zapalnik Otwarty — Zasada Nieenumeratywna

> Powiązania: [`SKILL.md`](SKILL.md) · [`zasada-delta.md`](zasada-delta.md) · [`sad-jako-adwersarz.md`](sad-jako-adwersarz.md) · [`stagnacja-procesowa.md`](stagnacja-procesowa.md) · kontrakt: [`../../contracts/danaco-contract-orchestrator.md`](../../contracts/danaco-contract-orchestrator.md) (4.2–4.3)

---

## 1. Zasada naczelna

Zapalnik jest **OTWARTY** — orchestrator **nie klasyfikuje** zdarzenia do predefiniowanej, zamkniętej
kategorii. Prompt **opisuje sytuację**; orchestrator **rozpoznaje** zapalnik z opisu i uruchamia
**pełny pipeline** z wywołaniem `delta`. Jedna infrastruktura — różne parametry wejściowe.

```
                DETERMINIZM W ODPOWIEDZI, NIE W WYZWALACZU

   WYZWALACZ (szeroki)                          ODPOWIEDŹ (sztywna)
   ┌───────────────────────────┐                ┌───────────────────────────────┐
   │ "cokolwiek nowego          │                │ ZAWSZE pełny re-run:           │
   │  wymagającego czynności    │  ─────────►    │ case → akta → ratio →          │
   │  procesowej"               │                │ strategia ⇄ sad → redakcja     │
   │ (w tym STAGNACJA)          │                │ z delegaturą delta             │
   └───────────────────────────┘                └───────────────────────────────┘
```

**Dlaczego tak.** Życie procesowe jest nieprzewidywalne — nie da się wyliczyć wszystkich zdarzeń
wymagających reakcji. Gdyby zapalnik był listą zamkniętą, system byłby **ślepy** na zdarzenie spoza
listy. Dlatego wyzwalacz jest szeroki, a odpowiedź sztywna: re-weryfikujemy **CAŁĄ** sprawę w świetle
nowego faktu, by nic się nie „prześlizgnęło" przez tylko część analizy.

---

## 2. Przykłady (lista NIEENUMERATYWNA — przykłady, NIE taksonomia)

> Poniższe grupy to **ilustracja**, nie klucz. Klasa (A–E) jest **parametrem fokusu** ustalanym przez
> orchestrator, a nie pozycją w zamkniętym katalogu.

```
NOWE DOKUMENTY (typowo klasa A):
  → nowe pismo procesowe strony przeciwnej (odpowiedź na pozew, replika, pismo przygotowawcze)
  → nowe postanowienie incydentalne sądu
  → nowe zarządzenie sądu (o uzupełnieniu braków, terminie, rygorze)
  → protokół z posiedzenia / nagranie z rozprawy (art. 157 KPC)
  → nowa opinia biegłego (art. 278 KPC)
  → nowy dokument dowodowy złożony przez stronę lub sąd

NOWE OKOLICZNOŚCI (typowo klasa A/B):
  → nowa okoliczność faktyczna ujawniona przez klienta
  → decyzja operatora o zmianie linii argumentacyjnej (klasa B — bez nowego dokumentu)
  → odkrycie nowego orzeczenia / precedensu mającego zastosowanie

ROZSTRZYGNIĘCIA NIEKORZYSTNE (klasa C — SĄD jako adwersarz):
  → wyrok I instancji niekorzystny → apelacja (art. 367 KPC)
  → postanowienie odmowne dot. złożonego wniosku → zażalenie (art. 394 KPC)
  → niekorzystne zarządzenie (zwrot pisma art. 130 KPC, odrzucenie, rygor)
  → odmowa udzielenia zabezpieczenia (art. 741 KPC — zażalenie)
  → oddalenie kluczowego wniosku dowodowego (zastrzeżenie art. 162 KPC + zarzut apelacyjny)

WĄTKI RÓWNOLEGŁE (klasa D — zawisłość / res iudicata):
  → nowe postępowanie powiązane wszczęte przez stronę
  → zmiana korelacji: litispendencja (art. 192 pkt 1 KPC) / res iudicata (art. 366 KPC) w powiązanej
  → usamodzielnienie się wątku incydentalnego

STAGNACJA PROCESOWA (klasa E — zapalnik NIEOCZYWISTY, SĄD/ORGAN jako adwersarz):
  → brak czynności sądu / organu przez nieuzasadniony czas
  → brak odpowiedzi strony przeciwnej na pisma procesowe
  → STAGNACJA = NOWA OKOLICZNOŚĆ — wymaga re-runu (patrz stagnacja-procesowa.md):
        case:      obliczenie czasu bezczynności, właściwy tryb skargi
        ratio:     ustawa z 17.06.2004 / KPA art. 37 / PPSA art. 55 (dobór wg trybu)
        strategia: skarga vs. ponaglenie vs. wniosek — co daje więcej i jest dopuszczalne
        sad:       test linii skargi na przewlekłość ("nieuzasadniona zwłoka")
        redakcja:  skarga na przewlekłość / ponaglenie / skarga na bezczynność
```

---

## 3. Klasy zapalników — parametry fokusu (NIE zawężają zakresu etapów)

| Klasa | Wyzwalacz (przykłady) | Cel adwersaryjny | Typowy tryb wyniku |
|---|---|---|---|
| **A** | Nowy materiał faktyczny / dowodowy | PRZECIWNIK | KORYGUJ / UZUPEŁNIJ |
| **B** | Nowa argumentacja / linia (bez nowego dokumentu) | PRZECIWNIK | KORYGUJ / UZUPEŁNIJ |
| **C** | Niekorzystne rozstrzygnięcie sądu | **SĄD** (nieformalny) | DODATKOWY (pionowy); oryginał UTRZYMAJ |
| **D** | Wątek równoległy (poziomy / pionowy) | PRZECIWNIK + zawisłość/res iudicata | DODATKOWY; oryginał UTRZYMAJ |
| **E** | Stagnacja / bezczynność sądu lub organu | **SĄD / ORGAN** (nieformalny) | DODATKOWY → skarga / ponaglenie |
| **…** | Cokolwiek nowego wym. czynności | Per sytuacja | Per sytuacja |

> Zapalnik OTWARTY → klasy to **PARAMETR** (fokus + cel adwersaryjny + domyślny tryb), a **NIE**
> zawężenie etapów. ZAWSZE pełny re-run: `case → akta → ratio → strategia → sad → redakcja`.

---

## 4. Dlaczego zapalnik jest otwarty (synteza metodyczna)

- **Zamknięta taksonomia byłaby niepełna** — prawo procesowe generuje zdarzenia trudne do przewidzenia.
- **Orchestrator ma kompetencję rozpoznania** zapalnika z opisu — bez „klucza" kategorii.
- **Pełny re-run jest bezpieczniejszy niż selektywny** — każdy etap może potrzebować aktualizacji, a
  koszt pominięcia (np. prekluzja dowodowa, utrata terminu) jest nieodwracalny.

---

## 5. LEARNING — jak rozpoznać zapalnik

> **Wzorzec.** Pytaj nie „do jakiej kategorii to pasuje", lecz „czy to wymaga **czynności
> procesowej**?". Jeśli tak — to zapalnik, niezależnie od formy.

> **Kontrprzykład 1 (fałszywy negatyw).** „Strona przeciwna nic nie złożyła, więc nic się nie dzieje".
> BŁĄD — **brak czynności** przez nieuzasadniony czas to klasa E (stagnacja). Bezczynność JEST
> zapalnikiem.

> **Kontrprzykład 2 (zawężenie etapów).** „To tylko nowe zarządzenie o terminie, więc dotykam jedynie
> case". BŁĄD — nowy termin może wymusić zmianę strategii (kolejność pism), a ta — re-test w sad.
> Re-run jest pełny.

> **Kontrprzykład 3 (zła klasa).** Potraktowanie niekorzystnego wyroku jak „korekty akt" (klasa A).
> BŁĄD — to klasa C: SĄD staje się adwersarzem, tryb DODATKOWY (wątek zaskarżenia pionowy), oryginał
> vs. przeciwnik UTRZYMANY.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
