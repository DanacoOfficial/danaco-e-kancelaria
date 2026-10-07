---
name: danaco-streszczenia
user-invocable: false
description: >
  Komponent etapu akta (M2) sporządzający zwięzłe streszczenie każdego dokumentu: temat, treść kluczowa, klasyfikacja, cytaty dosłowne z pinpointem i powiązania relacyjne. Zapis do danaco-index jako warstwa poznawcza dla każdego dokumentu — paliwo twardego warunku powrotu do akt (filtr relacyjny R6) w delegaturze delta. Brak streszczeń (TBD-01) wymusza zawsze głęboki powrót do akt. Komponent nowy, bez własnej bramki; docelowe narzędzie dla każdego dokumentu pozostaje w stanie TBD-01.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-streszczenia

> **Status:** 🆕 NOWY komponent · ⚠ TBD-01 (narzędzie streszczeń per-dokument)

> Plik referencyjny komponentu — konsumowany przez agenta etapu (`Read`), nie jest samodzielnym skillem. Kontrakt wywołania: [`contract.md`](contract.md).
> Decyzja o narzędziu per-dokument: [`TBD.md`](TBD.md) · spec systemowy: [`../../../tbd/tbd-01-streszczenia-impl.md`](../../../tbd/tbd-01-streszczenia-impl.md).
> Moduł: [`../../../stages/akta/modules/danaco-mod-streszczenia.md`](../../../stages/akta/modules/danaco-mod-streszczenia.md) (M2).

---

## Identyfikator kanonalny

`danaco-streszczenia`

## Rola

Sporządza **zwięzłe streszczenie każdego dokumentu akt** — procesowalne przez
dalsze moduły i, kluczowo, stanowiące **paliwo twardego warunku powrotu do akt
(filtr relacyjny R6)** w delegaturze delta. Jeden dokument = jedno streszczenie,
indeksowalne i adresowalne, zapisane w `danaco-index` (warstwa poznawcza), nie w
`danaco-agent-vault`.

### Dlaczego streszczenie per-dokument, a nie zbiorcze (learning)

Streszczenie per-dokument **nie jest „skrótem dla wygody"**. Pełni rolę **indeksu
relacyjnego**. Gdy w przyszłości pojawi się zapalnik delty (nowy dokument,
niekorzystny wyrok), orchestrator musi szybko ustalić, **których wcześniejszych
dokumentów dotyczy** nowy materiał — bez ponownego czytania całych akt. To
streszczenia (`danaco-index.streszczenia[]`) dają tę „płytką" warstwę pokrycia, na
której opiera się decyzja **FALSE** twardego warunku (R6): *„nowy dokument nie
dotyka żadnego dokumentu, na którym zbudowano linię → nie ma potrzeby głębokiego
powrotu do akt"*.

Diagnostyka (`danaco-diagnostic`) buduje rekonstrukcję **całości**; streszczenia
działają na innym poziomie — odpowiadają „co zawiera ten konkretny plik i czy
warto go ponownie czytać". Bez tej warstwy delta musiałaby albo skanować wszystko
od nowa (kosztownie), albo zgadywać (ryzykownie).

### Dlaczego brak streszczeń jest kosztowny (learning)

Gdy `danaco-streszczenia` = TBD-01 (narzędzie niegotowe), delegatura delta
**zawsze** wymusza pełny, głęboki powrót do akt (3-krotne filtrowanie każdego
zdania, dekonstrukcja do przecinka) — bo bez płytkiego pokrycia nie da się
bezpiecznie orzec FALSE. Streszczenie jest więc **inwestycją w taniość przyszłych
re-runów**: koszt ponoszony raz w biegu bazowym, oszczędność wielokrotna w każdej delcie.

## Etap i moduł

Etap: `danaco-akta` | Moduł: `danaco-mod-streszczenia` (M2 — po wczytaniu
technicznym M1, przed rekonstrukcją M3).

## Warunek aktywacji

| Tor | Warunek |
|---|---|
| **bazowy** (nowa sprawa) | ZAWSZE — streszczenie każdego dokumentu z katalogu (M1) |
| **delta** | ZAWSZE — streszczenie każdego NOWEGO dokumentu + aktualizacja powiązań relacyjnych + re-test twardego warunku (R6) |

## Wywołanie

Komponent specjalistyczny wywoływany przez `danaco-agent-akta` w M2. Do czasu
wdrożenia narzędzia docelowego (TBD-01) realizowany **trybem zastępczym**:
ekstrakcja tekstu (`danaco-tool-pdf-tekst`) → streszczenie wg schematu (poniżej)
→ zapis (`danaco-tool-sprawa-zapisz`). Każde uruchomienie trybu zastępczego
**adnotuje TBD-01** w `danaco-log`.

## Wejście / Wyjście

**Wejście:**
```
index_dokumentow[] (z danaco-tools, M1) + treść wyekstrahowana (M1)
```

**Wyjście:**
```json
// vault.akta.streszczenia[]  ORAZ  danaco-index.streszczenia[]
{
  "id_dok": "DOK-N",
  "temat": "string — 1 zdanie: czego dokument dotyczy",
  "tresc_kl": ["fakty / twierdzenia / wnioski / żądania"],
  "klasyfikacja": "pismo procesowe|orzeczenie|dowód|umowa|korespondencja|inne",
  "cytaty": [{"verbatim": "string", "pinpoint": "DOK-N:strona:akapit"}],
  "powiazania": ["id_dok innych dokumentów, z którymi koreluje"],
  "status": "nowy|przetworzony|delta"
}
```

**Zależności:** wejście z `danaco-tools` (M1). Wyjście do `danaco-index`
(warstwa poznawcza, dostępna dla delty i Hub) — **NIE** do `danaco-agent-vault`
jako wynik roboczy etapu. Cytaty są **kandydatami** na pinpointy W2 (M3) i
twierdzenia przeciwnika (M4).

### Schemat streszczenia (5 pól — per dokument)

```
1. TEMAT          — 1 zdanie (o czym jest, jaka czynność/zdarzenie)
2. TREŚĆ KLUCZOWA — bullety: fakty / twierdzenia / wnioski / żądania
3. KLASYFIKACJA   — pismo procesowe | orzeczenie | dowód | umowa | korespondencja | inne
4. CYTATY         — dosłowne, z pinpointem (DOK-N:strona:akapit) — kandydaci na fakt/twierdzenie
5. POWIĄZANIA     — do których innych dokumentów odsyła / z którymi koreluje
```

## Zasady specyficzne

- **Zapis do `danaco-index`, nie do vault** — streszczenie jest rekordem indeksu
  sprawy (dostępnym dla delty i Hub), a nie wynikiem roboczym pojedynczego etapu.
- **Cytaty zawsze verbatim z pinpointem** — parafraza nie nadaje się na późniejsze
  wierne powołanie (bramka 8 na etapach prawnych; R3 w M4).
- **Klasyfikacja jednoznaczna** — typ pisma steruje dalszą pracą modułów.
- **Streszczenie ≠ analiza** — nie oceniaj prawdziwości/sporności (to W2 i M4);
  rejestruj wiernie. Streszczenie ma być **operacyjne dla delty**: pozwalać ocenić,
  czy dokument dotyka tematu zapalnika.
- **⚠ TBD-01:** narzędzie docelowe per-dokument niegotowe → tryb zastępczy + adnotacja.

## Reguły jakościowe (obowiązkowe)

- Każdy dokument w katalogu ma streszczenie — brak streszczenia to **luka**, nie pominięcie.
- Cytaty dosłowne zawsze z pinpointem (DOK:strona:akapit).
- Powiązania relacyjne wypełnione — to one zasilają filtr R6 delty.
- Brak streszczenia sygnalizowany jako TBD-01 w `danaco-log` (NIE symuluje PASS).

## Zakazy bezwzględne

- Streszczenie zmyślone dla dokumentu nieodczytanego (brak warstwy tekstowej → oznacz, nie wymyślaj).
- Cytat dosłowny bez pinpointu.
- Zapis streszczeń do `danaco-agent-vault` zamiast `danaco-index`.
- Zakończenie M2 bez zapisu sekcji per dokument do `danaco-index`.

## Warunki techniczne i prawne

- **Techniczne:** ekstrakcja przez `danaco-tool-pdf-tekst`/`pdf-analiza`; zapis
  sekcji per dokument (`danaco-tool-sprawa-zapisz`); powiązanie z hashem (z
  `danaco-tools`); narzędzie docelowe per-dokument — TBD-01; format parsowalny
  przez Hub (zależność TBD-06 ← TBD-01).
- **Prawne:** cytaty dosłowne z pinpointem służą późniejszemu **wiernemu powołaniu**
  (wierność cytatu — bramka 8 na etapach prawnych) — streszczenie nie jest źródłem
  prawa, lecz indeksem materiału.

## Metodyka (learning) — jak myśleć o streszczeniu per dokument

> Pytanie nie brzmi „jak skrócić ten dokument", lecz **„czy w przyszłości, bez
> ponownego czytania całych akt, dowiem się, czy nowy zapalnik delty w ogóle
> dotyczy tego dokumentu"**. Streszczenie nie jest skrótem dla wygody — jest
> indeksem relacyjnym, na którym stoi decyzja FALSE twardego warunku R6.

Wzorzec rozumowania (krok po kroku):

```
KROK 1  TEMAT (1 zdanie)      → o czym dokument, jaka czynność/zdarzenie
KROK 2  TREŚĆ KLUCZOWA        → fakty/twierdzenia/wnioski/żądania, wiernie, bez oceny
KROK 3  CYTATY z pinpointem   → verbatim, DOK-N:strona:akapit — kandydat na fakt W2 (M3)
KROK 4  POWIĄZANIA            → z którymi innymi dokumentami koreluje (paliwo R6)
```

Wzorzec myślenia: koszt streszczenia ponosisz RAZ w biegu bazowym; oszczędność wielokrotną
zbiera KAŻDA przyszła delta. Brak streszczeń (TBD-01) nie „oszczędza" pracy —
przenosi ją, pomnożoną, na każdy przyszły powrót do akt (który musi wtedy być
pełny i głęboki, bo nie ma płytkiego pokrycia do bezpiecznego orzeczenia FALSE).

Kontrprzykład: streścić dokument, którego warstwy tekstowej nie udało się
odczytać (np. skan bez OCR) — zamiast oznaczyć brak wprost, zmyślić prawdopodobną
treść. To zanieczyszcza indeks fałszywym sygnałem, na którym później oprze się
decyzja delty o pominięciu powrotu do akt.

## Powiązania

- Kontrakt wywołania: [`contract.md`](contract.md) · Znacznik decyzji: [`TBD.md`](TBD.md)
- Spec TBD systemowy: [`../../../tbd/tbd-01-streszczenia-impl.md`](../../../tbd/tbd-01-streszczenia-impl.md)
- Dostawca tekstu: [`../danaco-tools/SKILL.md`](../danaco-tools/SKILL.md)
- Konsument streszczeń: [`../danaco-diagnostic/SKILL.md`](../danaco-diagnostic/SKILL.md) (cytaty → W2/M4) + delegatura delta (filtr R6)
- Moduł: [`../../../stages/akta/modules/danaco-mod-streszczenia.md`](../../../stages/akta/modules/danaco-mod-streszczenia.md)
- Delta (twardy warunek): `../../../stages/delta/twardy-warunek-akt.md`
- Kontrakt etapu: [`../../../contracts/danaco-contract-akta.md`](../../../contracts/danaco-contract-akta.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
