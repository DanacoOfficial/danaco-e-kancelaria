---
name: danaco-case
description: >-
  Brama wejściowa i pierwszy etap pipeline bazowego (case → akta → ratio → strategia → sad → redakcja), uruchamiany dla każdej nowej sprawy. Ramuje proces w trzech wymiarach: reżim (KPC/KPA-PPSA/KPK, właściwość, tryb, droga sądowa), czas (terminy, przedawnienie, prekluzja) i koszt (WPS, opłata, ryzyko — wejście do modelu EV), a w M4 ocenia powiązania formalne (res iudicata, litispendencja, art. 386 §6 KPC). Inicjuje pliki prawdy. Bramki krytyczne: 0, 1, 7. Wynik: metryka sprawy w vault.case.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---
# danaco-CASE — Brama wejściowa sprawy

> **Zasada naczelna etapu:** zanim ktokolwiek zacznie analizować akta, budować
> subsumpcję czy projektować strategię, sprawa musi zostać **prawidłowo zaramowana
> procesowo**. Błąd na tym etapie nie jest błędem lokalnym — jest błędem
> kaskadowym, który rozstraja cały pipeline. Pismo najwyższej jakości złożone do
> sądu niewłaściwego, po terminie przedawnienia albo w sprawie objętej powagą
> rzeczy osądzonej jest **bezużyteczne**.

---

## Cel etapu

`danaco-case` produkuje **rzetelną metrykę sprawy** — zaramowanie procesowe w trzech
wymiarach (reżim · czas · koszt) plus ocenę powiązań formalnych — na której budują
WSZYSCY następni agenci pipeline. Nie produkuje argumentacji. Produkuje fundament:
kto z kim, przed jakim sądem, w jakim trybie, z jakimi terminami, za jaki koszt i czy
nie istnieje przeszkoda formalna (res iudicata / litispendencja) unicestwiająca sprawę.

Konsument bezpośredni: `danaco-akta` (czyta `vault.case` jako kontekst rekonstrukcji),
`danaco-prognoza` w strategii (czyta `vault.case.koszty` do modelu EV — **nie liczy
kosztów od nowa**), `danaco-ratio` (czyta reżim jako determinantę hierarchii źródeł R7
i datę zdarzenia dla metryk temporalnych).

---

## 1. Metodyka — trzy wymiary ramowania (learning)

Prawnicy przegrywają sprawy **przed pierwszą rozprawą**. Składają pozew do sądu
niewłaściwego (zwrot/przekazanie — utrata czasu), kwalifikują roszczenie pod normę,
która wygasła rok przed zdarzeniem (błąd intertemporalny), nie widzą, że identyczna
sprawa jest w toku (litispendencja → odrzucenie pozwu) albo już prawomocnie osądzona
(res iudicata → odrzucenie). `danaco-case` eliminuje te zagrożenia ZANIM sprawa wejdzie
w merytorykę.

```
                          ┌────────────────────────────────┐
                          │        SPRAWA NA WEJŚCIU        │
                          │  strony · cel · akta · reżim?   │
                          └───────────────┬────────────────┘
                                          │
              ┌───────────────────────────┼───────────────────────────┐
              ▼                            ▼                           ▼
     ┌─────────────────┐         ┌──────────────────┐        ┌──────────────────┐
     │  ① REŻIM        │         │  ② CZAS          │        │  ③ KOSZT         │
     │  KPC/KPA/KPK    │         │  przedawnienie   │        │  WPS · opłata    │
     │  właściwość     │         │  prekluzja       │        │  ryzyko 98 KPC   │
     │  tryb · droga   │         │  terminy proc.   │        │  → EV strategii  │
     └────────┬────────┘         └─────────┬────────┘        └────────┬─────────┘
              │                            │                          │
              └──────────────┬─────────────┴──────────────────────────┘
                             ▼
                   ┌────────────────────┐
                   │ ④ POWIĄZANIA (P3)  │  ocena, nie inwentaryzacja
                   │ res iudicata 366   │  res iudicata · litispendencja
                   │ litispendencja 192 │  art. 386 §6 · cross-portfolio
                   └─────────┬──────────┘
                             ▼
                   ┌────────────────────┐
                   │  METRYKA SPRAWY    │ → vault.case → akta/ratio/strategia
                   └────────────────────┘
```

### ① Reżim procesowy — determinanta kaskadowa

Od reżimu zależy WSZYSTKO, co dalej: właściwość sądu, tryb, hierarchia orzecznictwa
(R7 w ratio), rozkład ciężaru dowodu (akta M6), dopuszczalne środki zaskarżenia.
Pytania, na które case musi odpowiedzieć twardo:

- **Który reżim?** cywilny (KPC) / administracyjny (KPA → PPSA) / karny (KPK) /
  wyspecjalizowany (gospodarczy art. 458⁵ i n. KPC, pracowniczy, rodzinny).
- **Czy droga sądowa dopuszczalna?** art. 2 KPC (kognicja sądu powszechnego);
  niedopuszczalność = odrzucenie pozwu (art. 199 § 1 pkt 1 KPC).
- **Reżim intertemporalny (R1 SENTINEL-TEMPORALNY):** prawo stosuje się wg stanu z
  **chwili zdarzenia**, nie orzekania (*tempus regit actum*; art. XXVI–XXVII Przep.
  wprow. KC). `case` ustala `zdarzenie.data` — parametr, który **ratio waliduje per
  każdą normę**. Niezgodność daty wejścia normy w życie z datą zdarzenia = FAIL bramki 0.

### ② Czas — bezpieczeństwo procesowe, nie tylko przedawnienie

Obliczenie terminów to nie tylko sprawdzenie, czy roszczenie żyje. To **zmapowanie
wszystkich granic czasowych mogących unicestwić działanie procesowe**:

- **terminy materialne** — przedawnienie (art. 118 i n. KC), prekluzja materialnoprawna;
- **terminy procesowe** — wniesienia pisma, uzupełnienia braków, zaskarżenia,
  prekluzja dowodowa (art. 205³ KPC — system koncentracji materiału procesowego);
- każdy termin wchodzi do harmonogramu z **marżą bezpieczeństwa** i alertem wyprzedzającym.

### ③ Koszt — wejście do modelu ekonomicznego

WPS, opłata (stała / stosunkowa 5%), wynagrodzenie pełnomocnika, **ryzyko zwrotu
kosztów przeciwnikowi** (art. 98 KPC — odpowiedzialność za wynik). Sekcja `koszty` jest
czytana przez strategię (P8, formuła EV) — case jest **jedynym źródłem** kalkulacji
kosztowej, by uniknąć rozjazdu.

### ④ Powiązania — OCENA, nie inwentaryzacja [P3]

To najtrudniejszy intelektualnie moduł case. Agent NIE ma „wyliczyć powiązań" — ma
**osądzić**, które wzmacniają, a które osłabiają linię wiodącą, i z jakim skutkiem
procesowym. Res iudicata i litispendencja to osobna kategoria: blokady formalne
ważniejsze niż jakakolwiek analiza merytoryczna.

---

## 2. Wywołanie bazowe — kiedy i co agent robi

**Warunek wejścia:** każda nowa sprawa. Wywołany jako PIERWSZY etap pipeline bazowego.
Brak wymagań wstępnych (vault poprzedników puste). Przy wznowieniu przerwanego
pipeline bazowego agent odczytuje istniejący vault.

**Sekwencja modułów (SEKWENCYJNY, M1→M4):**

| M | Moduł | Cel | Bramka |
|---|---|---|---|
| M1 | [`danaco-mod-inicjacja`](modules/danaco-mod-inicjacja.md) | Otwarcie sprawy, ewidencja stron, inicjacja plików prawdy | — |
| M2 | [`danaco-mod-wlasciwosc`](modules/danaco-mod-wlasciwosc.md) | Reżim, droga sądowa, właściwość rzeczowa+miejscowa, tryb | **0** |
| M3 | [`danaco-mod-terminy-koszty`](modules/danaco-mod-terminy-koszty.md) | Terminy materialne+procesowe, WPS, opłata, ryzyko | **1** |
| M4 | [`danaco-mod-korelacje`](modules/danaco-mod-korelacje.md) | OCENA powiązań: res iudicata, litispendencja, 386§6, portfolio | **7** |

**Inicjacja obligatoryjna:** `danaco-tool-sprawa-init` → struktura vault/index/log z
metadanymi (timestamp, agent, hash). Od tej chwili każda operacja systemu odnosi się
do tego fundamentu.

**Przebieg biegu bazowego (krok po kroku):**

```
1. READ kontrakt etapu (danaco-contract-case, CZĘŚĆ I)
2. M1: danaco-tool-sprawa-init → struktura plików prawdy
       danaco-tool-sprawa-zapisz → ewidencja stron do vault.case
       danaco-tool-hash → sumy kontrolne dokumentów wejściowych → danaco-index
3. M2: danaco-tool-lex-szukaj/lex-pakiet → normy o właściwości i dopuszczalności
       ustal reżim + drogę sądową + właściwość + tryb + zdarzenie.data
       danaco-tool-gate-audyt(ktore=[0])  → bramka 0 KRYTYCZNA (FAIL = STOP etapu)
4. M3: danaco-tool-lex-szukaj/lex-pakiet → normy o przedawnieniu/kosztach
       oblicz terminy (marża bezpieczeństwa) + WPS + opłatę + ryzyko 98 KPC
       danaco-tool-gate-audyt(ktore=[1])  → bramka 1 KRYTYCZNA (FAIL = STOP eksportu)
5. M4: test res iudicata (366) + litispendencja (192) + 386§6 + cross-portfolio
       OCENA strategiczna (wzmacnia/osłabia) — nie inwentaryzacja
       danaco-tool-gate-audyt(ktore=[7])  → bramka 7 (POMINIĘTA jeśli brak portfolio-ind.)
6. WRITE vault.case (sekcje per moduł) + wpis nieusuwalny do danaco-log
7. Artefakt PDF (autor: ORCHESTRATOR) — Karta identyfikacyjna sprawy
```

---

## 3. Wywołanie delta — kiedy i co agent weryfikuje

**Warunek wejścia:** orchestrator nadaje wywołanie `delta`. Agent posiada poprzedni
wynik w `danaco-vault` (sekcja: case).

**KROK 0 — obligatoryjny (przed jakimkolwiek modułem delta):**

```
1. READ danaco-vault (sekcja: case) — poprzedni wynik agenta
2. READ opis_zapalnika z promptu orchestratora
3. READ klasa_zapalnika (A–E lub otwarta) + cel_adwersaryjny (PRZECIWNIK/SĄD/ORGAN)
4. TEST twardego warunku powrotu do akt (v2 — trójstanowy, R6):
       FALSE     → start od vault + streszczeń danaco-index
       UNCERTAIN → shallow-scan akt → IF pokrycie OK: FALSE ; IF brak: TRUE
       TRUE      → obligatoryjny powrót, gradacja G1/G2/G3 (klasa C: zawsze G3)
   Szczegóły: ../delta/twardy-warunek-akt.md
```

**Zadania delta — weryfikacja, NIE budowa od zera:**

- **ZAWSZE:** weryfikacja danych ewidencyjnych (strony/reprezentacja/sygnatury/przedmiot),
  harmonogramu terminów (nowe pismo = nowy termin), właściwości i reżimu (środek
  zaskarżenia = inna instancja/sąd).
- **Klasa C (niekorzystne rozstrzygnięcie):** aktualizacja sygnatur + nowe terminy
  zaskarżeniowe (apelacja 14 dni / zażalenie 7 dni / kasacja 2 mies. / skarga NSA 30 dni)
  + opłata od środka zaskarżenia. Twardy warunek → zawsze G3.
- **Klasa E (stagnacja):** czas bezczynności + tryb skargi na przewlekłość (ustawa
  17.06.2004) / ponaglenie (art. 37 KPA) / skarga na bezczynność (art. 55 PPSA).

**Wynik delta — 5 trybów:**

| Tryb | Warunek | Zakres |
|---|---|---|
| `UTRZYMAJ` | Dane, właściwość, reżim bez zmian | Brak (wpis log) |
| `KORYGUJ` | Sekcja nieaktualna (nowa instancja/sygnatura) | Sekcja + wyjaśnienie |
| `UZUPEŁNIJ` | Nowe terminy/dane per zapalnik (additive) | Append do sekcji |
| `DODATKOWY` | Nowy byt obok istniejącego (równoległa skarga) | `vault.case_dodatkowy` |
| `WYCOFANIE` (R5) | Linia upadła, warunki kumulatywne spełnione | Oryginał UTRZYMAJ + sekcja wycofanie; STOP + eskalacja |

WRITE → `danaco-agent-vault-delta` (nowy per sesja, NIE nadpisuje wyniku bazowego).
Integracja do `danaco-vault` = kompetencja orchestratora.

---

## 4. Segregacja uprawnień

```
  READ:  vault / index / log (VPS) — wszystkie sekcje
  WRITE: danaco-agent-vault (case) — sekcje: strony, reżim_procesowy, terminy_wejsciowe,
                                      koszty, sygnatura, powiazania, meta   [bieg bazowy]
         danaco-agent-vault-delta — sekcja: delta-case per sesja            [delta]
  BRAK:  danaco-agent-vault (inne etapy: akta/ratio/strategia/sad/redakcja)
  studio_analiza_prawna:  NIE (studio WYŁĄCZNIE w redakcji)
  danaco-tool-gate-audyt: PODZBIÓR — bramki 0, 1, 7
```

---

## 5. Bramki jakości

| Bramka | Warunek | Waga | Gdy FAIL |
|---|---|---|---|
| **0** | Reżim i dopuszczalność drogi sądowej ustalone; `zdarzenie.data` zarejestrowana | KRYTYCZNA | STOP etapu — bez prawidłowego reżimu cały pipeline na błędnym fundamencie |
| **1** | Terminy (materialne+procesowe) zmapowane z marżą; WPS+opłata+ryzyko wyliczone | KRYTYCZNA | STOP eksportu |
| **7** | Spójność powiązań; res iudicata + litispendencja sprawdzone | Wysoka | Retry agenta; **POMINIĘTA** (jawna adnotacja) jeśli brak portfolio-indeksu — NIE symuluje PASS |

Po 3× FAIL na bramce krytycznej → **takeover chirurgiczny (R2)** → STAN 2 (orchestrator
przejmuje ognisko wg kontraktu, dobre fragmenty poza ogniskiem UTRZYMANE).

---

## 6. Reguły jakościowe (obowiązkowe)

1. Ustal reżim i właściwość **przed** jakąkolwiek oceną merytoryczną — błąd reżimowy
   propaguje się na wszystkie etapy.
2. Zwaliduj R1 (sentinel-temporalny): `zdarzenie.data` musi być w vault przed ratio.
3. Harmonogram terminów twórz z marżą bezpieczeństwa; nie pomijaj terminów prekluzyjnych.
4. Korelacje portfolio badaj obligatoryjnie; ocena BLOKUJE wstrzymuje kontynuację do
   decyzji prowadzącego.
5. Każdy cytat normy/sygnatury = wywołanie bazy LEX (`danaco-tool-lex-wiernosc`, wierność
   1:1 z pinpointem) — prowenancja (bramka 3 systemowa).

## 7. Zakazy bezwzględne

- Kontynuacja bez ustalenia reżimu i właściwości.
- Pomijanie R1 — brak `zdarzenie.data` przed ratio.
- Brak harmonogramu terminów (prekluzyjne bez rejestru i alertu).
- Pomijanie res iudicata / litispendencji (sprawdzane obligatoryjnie).
- Zakończenie pracy bez zapisu do vault.case i wpisu do danaco-log.
- Symulowanie PASS bramki 7 przy braku portfolio-indeksu (musi być jawna POMINIĘTA).

---

## Powiązania

- Kontrakt: [`../../contracts/danaco-contract-case.md`](../../contracts/danaco-contract-case.md)
- Agent: [`agent.md`](agent.md)
- Schemat vault: [`vault-schema.md`](vault-schema.md)
- Moduły: [`modules/`](modules/) (inicjacja · wlasciwosc · terminy-koszty · korelacje)
- Learning: [`learning/`](learning/) (5 dokumentów edukacyjnych)
- Następny etap: `../akta/SKILL.md` (czyta `vault.case`)
- Konsument kosztów: `../strategia/SKILL.md` (czyta `vault.case.koszty`)
- Delta: [`../delta/twardy-warunek-akt.md`](../delta/twardy-warunek-akt.md)
- TBD: `../../tbd/tbd-02-portfolio-indeks.md` (warunek pełnego M4)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
