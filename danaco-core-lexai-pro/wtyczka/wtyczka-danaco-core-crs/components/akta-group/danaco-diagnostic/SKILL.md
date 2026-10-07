---
name: danaco-diagnostic
user-invocable: false
description: >
  Silnik deep analysis etapu akta: rekonstrukcja 3-warstwowa (W1 chronologia, W2 mapa faktów z przypisaniem dowodowym, W3 argumentacja — M3) oraz 6-wymiarowa dekompozycja narracji przeciwnika z parami adwersaryjnymi v7 (BLOK A modułu M4, P4). Wyznacza najsłabszy punkt narracji i dostarcza materiał, na którym silnik hipotezy obalającej (korelacje, BLOK B) buduje falsyfikowalne hipotezy niewiarygodności. Każdy wymiar z pinpointem (R3); egzekwowany przez bramki 2 (KRYTYCZNA) i 7.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-diagnostic

> Plik referencyjny komponentu — konsumowany przez agenta etapu (`Read`), nie jest samodzielnym skillem. Kontrakt wywołania: [`contract.md`](contract.md).
> Moduły: [`../../../stages/akta/modules/danaco-mod-rekonstrukcja.md`](../../../stages/akta/modules/danaco-mod-rekonstrukcja.md) (M3) · [`../../../stages/akta/modules/danaco-mod-dekompozycja.md`](../../../stages/akta/modules/danaco-mod-dekompozycja.md) (M4).

---

## Identyfikator kanonalny

`danaco-diagnostic`

## Rola

**Silnik rekonstrukcji i dekompozycji** — przekształca surowy materiał akt w
ustrukturyzowaną wiedzę o sprawie na dwóch poziomach:

1. **Rekonstrukcja 3-warstwowa (M3):** W1 chronologia (oś czasu jako dowód) ·
   W2 mapa faktów z przypisaniem dowodowym (art. 6 KC) · W3 analiza argumentacyjna.
2. **Dekompozycja 6-wymiarowa narracji przeciwnika (M4, BLOK A, P4 v7):** rozkład
   narracji oponenta na sześć wymiarów, każdy w parze adwersaryjnej *co eksponuje
   / co przemilcza*; wynik wskazuje **najsłabszy punkt** i karmi silnik hipotezy
   obalającej wiarygodność (BLOK B → `danaco-tool-korelacje`).

`danaco-diagnostic` jest **dostawcą materiału dla rdzenia systemu** (P1): sam
buduje 6-wymiarową mapę słabości narracji i najsłabszy punkt, ale *falsyfikowalną
hipotezę niewiarygodności* formuje już silnik korelacji (BLOK B). Granica jest
celowa: diagnostyka identyfikuje **co** w narracji jest słabe, korelacje
dowodzą **dlaczego** strona jest niewiarygodna.

### Dlaczego rekonstrukcja musi poprzedzać każdą subsumpcję (learning)

Subsumpcja w `danaco-ratio` („norma + fakt = skutek") jest tak mocna, jak fakt, na
którym stoi. Jeśli fakt jest nieustalony albo nieudowodniony, najlepsza analiza
prawna zawodzi (art. 6 KC — kto twierdzi, ten dowodzi). Dlatego diagnostyka
**najpierw** ustala stan faktyczny (W2), a dopiero potem ratio go subsumuje.
Chronologia (W1) **nie jest tłem** — bywa dowodem: ujawnia oświadczenie złożone
po terminie (prekluzja), czynność poprzedzającą rzekomą przyczynę (obalenie
związku przyczynowego) albo dwie wersje zdarzeń niedające się ułożyć w jednym
ciągu czasowym (sprzeczność temporalna → paliwo dla M4).

### Dlaczego dekompozycja 6-wymiarowa wygrywa sprawy (learning)

Przeciwnik nie przedstawia faktów neutralnie — **eksponuje korzystne, przemilcza
niewygodne**. Polemika z jego *prawem* rzadko wystarcza (on też zna prawo). Realna
przewaga rodzi się, gdy rozłożymy jego narrację na pary adwersaryjne i pokażemy,
że *to, co przemilcza*, obala *to, co eksponuje*. Sąd, który raz uzna stronę za
niewiarygodną w jednym punkcie, z ostrożnością przyjmuje całość jej twierdzeń
(art. 233 § 1 KPC — swobodna ocena dowodów). Obalenie wiarygodności ma więc
**efekt promieniujący** na całą sprawę. Diagnostyka buduje mapę, która ten efekt
umożliwia.

## Etap i moduł

Etap: `danaco-akta` | Moduły: `danaco-mod-rekonstrukcja` (M3) i
`danaco-mod-dekompozycja` (M4, BLOK A). M3 i M4 idą **równolegle** (agent 1 / agent
2), scalają się na grafie sprawy: fakty W2 (M3) konfrontowane z twierdzeniami
przeciwnika (M4) → korelacje krzyżowe.

**Synchronizacja równoległa M3↔M4:** BLOK A (dekompozycja) może startować równolegle
z M3, ale BLOK B (`danaco-tool-korelacje`, silnik hipotezy P1) **czeka na W2 z M3**.
Jeśli M3 nie ukończy rekonstrukcji przed inicjacją BLOK B → `E_DIAGNOSTIC_005`
(wstrzymanie BLOK B, adnotacja `M4_WSTRZYMANY_NA_W2`, escalacja po timeout).

## Warunek aktywacji

| Tor | Warunek |
|---|---|
| **bazowy** (nowa sprawa) | ZAWSZE — serce etapu; bez rekonstrukcji subsumpcja stoi na piasku |
| **delta** | ZAWSZE — weryfikacja W1/W2/W3 i profilu narracyjnego wobec nowych dokumentów; **klasa C:** ten sam aparat 6-wymiarowy zastosowany do uzasadnienia wyroku (sąd jako nieformalny adwersarz); wynik twardego warunku akt jest **trójstanowy**: FALSE (filtr relacyjny, przetworzenie zmienionych sekcji) / UNCERTAIN (powrót częściowy do sekcji dotkniętych zapalnikiem) / TRUE (pełna rekonstrukcja od zera); brak streszczenia M2 (TBD-01) → zawsze TRUE (`E_DIAGNOSTIC_008`) |

## Wywołanie

Silnik analityczny uruchamiany przez `danaco-agent-akta` w M3 i M4 (BLOK A).
Wywołanie: `danaco-tool-diagnostic`. W M4 jego wyjście (`najslabszy_punkt`,
dekompozycja) zasila `danaco-tool-korelacje` (BLOK B, P1), `danaco-strategia` M2
(armata) i `danaco-subsumpcja` (etap ratio, M4 — kotwica).

## Wejście / Wyjście

**Wejście:**
```
M3: index_dokumentow[] + treść (z danaco-tools) + streszczenia[] (danaco-streszczenia)
M4: narracja przeciwnika (twierdzenia z pinpointem) + mapa_faktow W2 (z M3)
    niespojnosci[] (z danaco-compas) jako sygnał wstępny
```

**Wyjście (M3 — rekonstrukcja_warstwy):**
```
W1_chronologia[]  : {data, zdarzenie, podmiot, pinpoint, luka_przed?}
W2_mapa_faktow[]  : {fakt, status: udowodnione|sporne|nieudowodnione, dowod, pinpoint}
W3_argumentacja   : {linia_wnioskodawcy, linia_oponenta, osie_sporu[], spojnosc}
```

**Wyjście (M4 BLOK A — dekompozycja_narracji):**
```json
{
  "faktyczny":      {"eksponuje":[], "przemilcza":[], "status_faktow":"prawdziwe|falszywe|sporne"},
  "prawny":         {"powoluje":[], "unika":[], "kwalifikacja":"trafna|bledna|wybiorcza"},
  "dowodowy":       {"mocne":[], "slabe":[], "znieksztalca":[]},
  "chronologiczny": {"os":"spojna|przestawiona|z_lukami", "manipulacja":[]},
  "podmiotowy":     {"role":"rzetelnie|zmodyfikowane", "opis":[]},
  "celowosciowy":   {"cel_jawny":"", "cel_ukryty":""},
  "najslabszy_punkt": "string — fundament armaty (strategia M2, R10)"
}
```

**Zależności:** wejście z `danaco-tools`, `danaco-streszczenia`, `danaco-compas`.
Wyjście: `danaco-tool-korelacje` (BLOK B, silnik hipotezy P1), `danaco-proof` (M6 —
W2), `danaco-subsumpcja` (subsumpcja na W2/kotwicy, etap ratio), `danaco-strategia` (najsłabszy punkt).
Graf: `danaco-tool-sprawa-podgraf` (węzły faktów + narracji).

### BLOK A — Dekompozycja 6-wymiarowa (pary adwersaryjne v7 — P4)

| Wymiar | Co eksponuje | Co przemilcza | Ocena |
|---|---|---|---|
| FAKTYCZNY | Fakty korzystne | Fakty niekorzystne | Prawdziwe / fałszywe / sporne |
| PRAWNY | Normy wygodne | Normy niewygodne | Kwalifikacja trafna / błędna / wybiórcza |
| DOWODOWY | Dowody mocne | Dowody słabe / brakujące | Dopuszczalność + siła |
| CHRONOLOGICZNY | Kolejność korzystna | Realna kolejność | Oś spójna / przestawiona / z lukami |
| PODMIOTOWY | Rola sprzyjająca | Rola niekorzystna | Wiarygodność oceniona |
| CELOWOŚCIOWY | Cel jawny | Cel ukryty (interes) | Strategia narracyjna |

**Format pary adwersaryjnej (P4 v7):**
```
CO TWIERDZI:          [twierdzenie str. przeciwnej — verbatim/parafraza z pinpointem]
CO FAKTYCZNIE WYNIKA: [ustalenie z materiału — z dowodem (D-N, pinpoint)]
```
**Minimum:** ≥ 3 ustalenia na wymiar (≥ 18 łącznie) — egzekwowane bramką 2.

## Zasady specyficzne

- **Para adwersaryjna obowiązkowa w KAŻDYM wymiarze** — to rdzeń metodyki v7.
  Wymiar bez pary (sama ekspozycja bez przemilczenia) jest niekompletny.
- **R-PINPOINT-ADWERSARYJNY (R3):** każdy wymiar i każde twierdzenie przypisane
  przeciwnikowi musi mieć pinpoint `dokument:strona:akapit`. Twierdzenie bez
  pinpointu → wymiar oznaczony niefalsyfikowalny, **niedopuszczalny do armaty/zarzutu**.
- **Granica wobec korelacji:** diagnostyka dostarcza materiał (dekompozycja +
  najsłabszy punkt); *falsyfikowalną hipotezę* buduje `danaco-tool-korelacje`
  (BLOK B). Nie formułuj tu hipotezy niewiarygodności — wskaż słabość i punkt.
- **Status faktu w W2:** `udowodnione` wymaga dowodu wprost z pinpointem; `sporne`
  — dowód kwestionowany/przeciwdowód; `nieudowodnione` — twierdzenie bez dowodu
  (→ luka M6). Fakt bez dowodu **nie wchodzi** do mapy (bramka 2: `FAKT_NIEUDOWODNIONY`).
- **Klasa C (delta):** uzasadnienie wyroku analizowane tym samym aparatem
  6-wymiarowym, podmiot = SĄD → błędy/przemilczenia sądu = fundament zarzutów
  zaskarżeniowych. Szczegóły: `../../../stages/delta/sad-jako-adwersarz.md`.

## Reguły jakościowe (obowiązkowe)

- Każdy fakt W2 z dowodem i pinpointem; fakt bez dowodu = twierdzenie (blokada bramki 2).
- Chronologia kompletna (W1), także zdarzenia pozornie nieistotne — to baza detekcji
  sprzeczności temporalnych w M4.
- ≥ 3 pary adwersaryjne na każdy z 6 wymiarów (P4); najsłabszy punkt jawnie wskazany.
- Każde twierdzenie przeciwnika z pinpointem (R3) — bez tego nie wejdzie do silnika P1.

## Zakazy bezwzględne

- Wymiar bez pary adwersaryjnej (eksponuje/przemilcza) — niekompletna dekompozycja.
- Twierdzenie przeciwnika bez pinpointu — niefalsyfikowalne, niedopuszczalne dalej.
- Formułowanie hipotezy niewiarygodności w diagnostyce (to rola `danaco-tool-korelacje`, BLOK B).
- Wpis faktu do W2 bez dowodu.
- Start BLOK B (`danaco-tool-korelacje`) przed dostępnością W2 z M3 (synchronizacja równoległa).
- Nadpisywanie vaultu bazowego wynikiem delta (delta pisze wyłącznie do `danaco-agent-vault-delta`).

## Obsługa edge case (zasady specyficzne — uzupełnienie)

| Przypadek | Zachowanie |
|---|---|
| Brak narracji przeciwnika (pismo jednostronne) | BLOK A: analiza na min. 3 wymiarach (FAKTYCZNY, DOWODOWY, CHRONOLOGICZNY); adnotacja `NARRACJA_NIEKOMPLETNA`; BLOK B: hipotezy generowane z materiału jednostronnego, oznaczone `JEDNOSTRONNE`; kody: `E_DIAGNOSTIC_001` |
| Twierdzenie bez pinpointu (R3) | Wymiar → `WYMIAR_NIEFALSYFIKOWALNY`; pominięty w BLOK B; lista w `danaco-log`; kod: `E_DIAGNOSTIC_002` |
| Niespójność węzła narracji z W2 | Trigger bramki 7; jeśli obalenie faktu udowodnionego → dodatkowo blokada bramki 2; kod: `E_DIAGNOSTIC_003` |
| Fakt bez dowodu w W2 | `FAKT_NIEUDOWODNIONY`; blokada bramki 2; przekazanie do M6 jako luka; kod: `E_DIAGNOSTIC_004` |
| Deadlock M3↔M4 (W2 niedostępne) | BLOK B wstrzymany; timeout → eskalacja orchestratorowi (R2); kod: `E_DIAGNOSTIC_005` |
| Klasa C bez uzasadnienia wyroku | Tryb ograniczony na sentencji + protokole; wynik `NIEPELNY_KLASA_C`; kod: `E_DIAGNOSTIC_006` |
| Brak narracji przeciwnika + klasa C jednocześnie | Tryb minimalny: BLOK A na materiale sądu, BLOK B zawieszony `BRAK_MATERIALU_ADWERSARYJNEGO`; eskalacja; kod: `E_DIAGNOSTIC_007` |
| Brak streszczenia M2 (TBD-01) w delta | Twardy warunek akt → zawsze TRUE (pełny powrót); kod: `E_DIAGNOSTIC_008` |
| < 3 sprzeczności w BLOK B | Bramka 2 FAIL → retry (max 2×) → takeover R2; kod: `E_DIAGNOSTIC_009` |

## Kontrprzykład (czego NIE robić — learning)

„Przeciwnik się myli co do prawa" → to **NIE** wynik diagnostyki narracyjnej w
sensie hipotezy P1; to spór prawny dla `danaco-ratio`. Dekompozycja M4 dotyczy
**faktów, dowodów i wiarygodności**, nie wykładni normy. Pomylenie tych
poziomów zasypuje silnik P1 pseudo-sprzecznościami prawnymi.

## Warunki techniczne i prawne

- **Techniczne:** silnik `danaco-tool-diagnostic`; wejście = materiał z `danaco-tools`
  + W2; wyjście do `danaco-tool-korelacje`, grafu, ratio, strategii; bramki 2, 7.
- **Prawne:** rekonstrukcja realizuje regułę ciężaru dowodu (art. 6 KC);
  dekompozycja służy ocenie wiarygodności (art. 233 § 1 KPC). Pinpoint verbatim
  (R3) chroni zarzut przed obroną „tego nie twierdziłem" na rozprawie.

## Metodyka (learning) — jak myśleć przy rekonstrukcji i dekompozycji

> Pytanie nie brzmi „co się stało", lecz **„co jest udowodnione, i co przeciwnik
> ukrywa, eksponując tylko wygodną część"**. Subsumpcja w `danaco-ratio` jest tak
> mocna, jak fakt, na którym stoi (art. 6 KC) — dlatego rekonstrukcja MUSI
> poprzedzać każdą subsumpcję, nigdy odwrotnie.

Wzorzec rozumowania (krok po kroku):

```
KROK 1  Zbuduj W1 (chronologia)   → oś czasu to dowód, nie tło (prekluzja, obalenie związku)
KROK 2  Zbuduj W2 (mapa faktów)   → każdy fakt: udowodnione / sporne / nieudowodnione + pinpoint
KROK 3  Rozłóż narrację przeciwnika na 6 wymiarów, w PARZE: co eksponuje / co przemilcza
KROK 4  Wskaż najsłabszy punkt    → materiał dla armaty (strategia), NIE gotowa hipoteza
```

Wzorzec myślenia: sąd, który raz uzna stronę za niewiarygodną w jednym punkcie,
z ostrożnością przyjmuje całość jej twierdzeń (art. 233 § 1 KPC) — obalenie
wiarygodności ma efekt promieniujący na całą sprawę, dlatego para adwersaryjna
(nie sama ekspozycja) jest rdzeniem metodyki.

Kontrprzykład: potraktować „przeciwnik się myli co do prawa" jako wynik
dekompozycji narracyjnej — to pomyłka poziomu. Dekompozycja M4 dotyczy faktów,
dowodów i wiarygodności, nie wykładni normy (to domena `danaco-ratio`); zmieszanie
tych poziomów zasypuje silnik hipotezy P1 pseudo-sprzecznościami prawnymi.

## Powiązania

- Kontrakt wywołania: [`contract.md`](contract.md)
- Dostawca materiału: [`../danaco-tools/SKILL.md`](../danaco-tools/SKILL.md) · sygnał niespójności: [`../danaco-compas/SKILL.md`](../danaco-compas/SKILL.md)
- Silnik hipotezy obalającej (BLOK B, P1): opisany w [`../danaco-proof/SKILL.md`](../danaco-proof/SKILL.md) (sekcja P1) — narzędzie `danaco-tool-korelacje`
- Konsument W2: [`../danaco-proof/SKILL.md`](../danaco-proof/SKILL.md) (M6 mapa dowodowa)
- Moduły: [`../../../stages/akta/modules/danaco-mod-rekonstrukcja.md`](../../../stages/akta/modules/danaco-mod-rekonstrukcja.md) · [`../../../stages/akta/modules/danaco-mod-dekompozycja.md`](../../../stages/akta/modules/danaco-mod-dekompozycja.md)
- Kontrakt etapu: [`../../../contracts/danaco-contract-akta.md`](../../../contracts/danaco-contract-akta.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
