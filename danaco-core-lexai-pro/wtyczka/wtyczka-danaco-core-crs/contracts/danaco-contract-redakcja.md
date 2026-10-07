---
name: danaco-contract-redakcja
description: >-
  Kontrakt dual-delegatura agenta etapu redakcja: przekład schematycznego
  materiału vault (kotwice, hipotezy, tezy linii wiodącej) na elitarną prozę
  pisma procesowego przez most argumentacyjny (P5), z jedynym wywołaniem
  danaco-tool-studio-analiza (M5) i finałem pełnego re-audytu DanacoGate 0–9,
  w delegaturze bazowej i delta. Szóste, ostatnie ogniwo sekwencji bazowej,
  obejmujące sześć modułów (M1 brief po M6 doręczenia); bramka 4 (brief
  zatwierdzony przez operatora) warunkuje wejście do M2–M6.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt Agenta Etapu Redakcja

**Zasada naczelna:** 1 kontrakt = 1 agent = 1 etap = 1 dokument z 2 delegaturami.
**Struktura:** CZĘŚĆ I (delegatura BAZOWA etapu) + CZĘŚĆ II (delegatura DELTA etapu).
**Wzorzec strukturalny:** zgodny z `contracts/_schema.md`.

---

## 0. CZYM JEST TEN ETAP — ROLA, CEL, MIEJSCE W WORKFLOW

Etap **redakcja** jest szóstym i **ostatnim** ogniwem sekwencji bazowej — to tu cała praca poprzednich etapów (reżim, fakty, subsumpcja, linia wiodąca przetestowana w sadzie) zamienia się w **gotowe pismo procesowe**, eksportowane jako PDF na papierze brandowym operatora. Redakcja nie wymyśla argumentów od nowa — **scala** je, **ubiera w język** najwyższego rejestru i **przepuszcza przez pełny audyt** przed wypuszczeniem w świat.

To jest etap, w którym jakość prawnicza staje się **jakością tekstu**. Najlepsza linia argumentacyjna przegra, jeśli zostanie zapisana językiem hedgingowym, bez pinpointów, z cytatami z pamięci zamiast z bazy. Redakcja jest **bramą wyjściową** systemu — i dlatego jest jedynym etapem z **pełnym re-audytem DanacoGate 0–9**.

### Trzy cechy konstytutywne etapu

1. **`danaco-tool-studio-analiza` WYŁĄCZNIE tutaj (M5).** Studio analiza prawna to narzędzie finalnej syntezy — wywoływane *tylko* w module generowania pisma, w żadnym innym etapie ani module. Wcześniejsze etapy produkują *materiał*; redakcja produkuje *pismo*.
2. **Most argumentacyjny (P5) — dwa człony.** Uzasadnienie nie jest monolitem „NORMA→FAKT→SUBSUMPCJA→WNIOSEK", lecz rozłożone na dwa weryfikowalne człony: **WSKAZUJE NORMĘ** + **POPIERA AUTORYTETEM** — każdy sprzężony z bramką 8.
3. **Finał DanacoGate 0–9 (po M5).** Jedyne miejsce pełnego re-audytu wszystkich dziesięciu bramek. Wynik: DOPUSZCZONE / DO POPRAWY / ZABLOKOWANE. Zasada czystości: **PDF czysty ALBO nieobecny — NIGDY z błędami**.

### Dlaczego tak — uzasadnienie metodyczne

Pismo procesowe jest **aktem performatywnym**: nie opisuje rzeczywistości, lecz ją *zmienia* (wywołuje skutki procesowe — bieg terminów, zawisłość sporu, obowiązek odpowiedzi). Dlatego jego forma jest częścią treści. Polski formalizm procesowy jest bezlitosny: pismo bez wymaganych elementów (art. 126 KPC), wniesione po terminie (art. 167 KPC), bez opłaty (art. 130² KPC) — jest **bezskuteczne**, niezależnie od jakości argumentacji. Redakcja egzekwuje tę formę bramkami KRYTYCZNYMI (0, 1, 2), zanim w ogóle dopuści ocenę merytoryczną. Hierarchia jest jasna: **najpierw dopuszczalność, potem siła**.

### ZASADA NACZELNA WEJŚCIA/WYJŚCIA — transformacja, nie kopiowanie

Wejście redakcji to materiał **generyczny i schematyczny**: kotwice 5-elementowe (`ratio.subsumpcja`), hipotezy P1, tezy linii wiodącej (`strategia.linia_wiodaca` — ranking `{id_kotwicy, S}`), pinpointy (`akta.mapa_dowodowa`), pary `WSKAZUJE_NORMĘ + POPIERA_AUTORYTETEM` (`ratio.orzecznictwo`), werdykty (`sad`). To **zapis telegraficzny — dane robocze, nie pismo**. Redakcja czyta go przez `danaco-tool-sprawa-projekcja` / `danaco-tool-sprawa-odczytaj`.

**Rdzeń etapu = PRZEBUDOWA tego materiału w PEŁNE AKAPITY WYWODU PRAWNICZEGO.** Każda istotna teza, kotwica i hipoteza z vault ma zostać **rozpisana w akapit z domkniętym mostem** (norma → fakt → dowód → kwalifikacja → skutek), w rejestrze elitarnym standardu Danaco Core CRS — Legal Style, z wcieleniem ośmiu zasad tego standardu (funkcja przed formą · most argumentacyjny · stanowczość z materiału · precyzja ponad ozdobność · prowenancja/zakaz fikcji · źródło staje się argumentem · antycypacja kontrargumentu · jawność ryzyka). Silnik transformacji: M2 (`danaco-mod-jezyk`); skład w architekturę: M5 (`danaco-mod-pismo`). **Redakcja transformuje, a nie kopiuje** — surowe pole vault nigdy nie trafia do treści pisma.

---

## NAGŁÓWEK

| Pole | Wartość |
|---|---|
| Etap | `danaco-redakcja` |
| Agent | `danaco-agent-redakcja` |
| Vault roboczy | `danaco-agent-vault` (sekcja: `redakcja`) |
| Pipeline | SEKWENCYJNY — 6 modułów (M1–M6) + finał DanacoGate 0–9 |
| Bramki | 1, 2, 4, 5\*, 6, 8 (per moduł) + pełny re-audyt 0–9 po M5 |
| Pozycja w sekwencji | SZÓSTY (ostatni) — po PASS sad lub 3×FAIL z PRZEPUŚĆ |
| Specyfika 1 | `danaco-tool-studio-analiza` WYŁĄCZNIE w M5 (żaden inny etap/moduł) |
| Specyfika 2 | Finał DanacoGate 0–9 — JEDYNE miejsce pełnego re-audytu |
| Specyfika 3 | M1 brief zatwierdzony przez operatora = warunek wejścia do M2–M6 |

*\* bramka 5 POMINIĘTA z jawną adnotacją, jeśli pismo nie jest środkiem zaskarżenia.*

<!-- DANACO:KONTRAKT:START — generowane z danaco_kontrakty; nie edytuj recznie -->
### 0a. Kontrakt agregowany etapu (źródło: `danaco_kontrakty`, auto-generowane)

> Sekcja generowana z `etapy_runtime.kontrakt_etapu('redakcja')` — suma kontraktów
> wszystkich komponentów wgranych do tego etapu. Nie edytuj ręcznie: zmiana progu w
> `danaco_wspolne/progi.py` lub reguły/zakazu w `danaco-kontrakty/*.yaml` propaguje
> się tu przez `skrypty/generuj_instrukcje.py`. Uzupełnia (nie zastępuje) mandatową
> strukturę `_schema.md` — atrybucja per komponent zachowana w tabeli progów.

**Bramki (suma z komponentów etapu):** 1, 2, 4, 5, 6, 8

#### Reguły jakościowe (suma kontraktów komponentów)
- Brief pisma w 11 elementach konstytutywnych — PUNKT KONTROLNY operatora.
- Pismo realizuje wszystkie elementy zatwierdzonego briefu (Gate 4).
- Min. 3 odwołania do ról stron; styl ekspercki; zakaz hedgingu.
- Pismo procesowe w kanonicznym wzorcu A–I (DOCX, edytowalne).

#### Zakazy (suma kontraktów komponentów)
- Pełne pismo przed akceptacją briefu przez operatora.

#### Progi liczbowe (wymuszane, z atrybucją per komponent)
| Komponent | Próg | Wartość (min.) |
|---|---|---|
| DanacoStudio | liczba_elementow_briefu | 11 |
| DanacoStudio | min_linii_pisma | 15 |
| DanacoStudio | min_odwolan_do_rol_stron | 3 |
| DanacoStudio | max_zdan_warunkowych | 3 |
| DanacoStudio | max_linii_wypunktowanych | 3 |
<!-- DANACO:KONTRAKT:END -->

---

## CZĘŚĆ I — DELEGATURA BAZOWA ETAPU

### 1. Warunek wejścia (bazowe)

Po przejściu bramki konfrontacji sad (**PASS** = werdykt `BRONI SIĘ`) lub **3×FAIL z PRZEPUŚĆ** (z checkpoint operatora — WARIANT B). Dodatkowo: **brief M1 zatwierdzony przez operatora** jest twardym warunkiem wejścia do M2 — bez zatwierdzenia agent NIE generuje pisma.

```
WARUNEK WEJŚCIA (twardy):
  proof_przejscia_PASS (z vault-sad)   OR   flag "3×FAIL — PRZEPUŚĆ" + checkpoint operatora
  AND brief M1 zatwierdzony (danaco-tool-hub-brief)
```

### 2. Specyfikacja wejścia (READ)

```
Z danaco-vault/strategia (READ):
    linia_wiodaca:  [{id_kotwicy, S, uzasadnienie}]
    armata:         {cios_glowny, podstawa, skutek}
    ewentualne:     [{id_kotwicy}]   ← jeśli petitum ewentualne aktywne

Z danaco-vault/ratio (READ):
    subsumpcja:           kotwice 5-elementowe (NORMA / PRÓG / FAKT / DOWÓD / SKUTEK)
    orzecznictwo:         ranking per kotwica + WSKAZUJE_NORMĘ + POPIERA_AUTORYTETEM
    argumentacja_niezbo:  klauzule generalne, lex specialis ukryta

Z danaco-vault/akta (READ):
    mapa_dowodowa:   ciężar dowodu + luki + wnioski dowodowe
    rekonstrukcja:   W1 (fakty) / W2 (chronologia) / W3 (argumentacja)

Z danaco-vault/case (READ):
    strony:          powód / pozwany / pełnomocnicy / dane
    reżim_procesowy: właściwość + tryb
    terminy:         deadline złożenia pisma

Checkpoint BRIEF: 11 elementów zatwierdzonych przez operatora (M1)
```

---

### 3. Moduły operacyjne

```
M1 brief ─▶ M2 język ─▶ [M3 zarzuty*] ─▶ [M4 zabezpieczenie*] ─▶ M5 generowanie ─▶ M6 doręczenia
   │            │             │                  │                      │                  │
 Gate 4      Gate 6        Gate 5*            Gate 1,2*           Gate 4,6,8           Gate 1
(operator)                                                            │
                                                                      ▼
                                                    ══ FINAŁ DanacoGate 0–9 (po M5) ══
                                                    DOPUSZCZONE / DO POPRAWY / ZABLOKOWANE
  * moduł / bramka WARUNKOWA (POMINIĘTA jeśli nieaktywowany — jawna adnotacja)
```

#### M1 — Brief redakcyjny (checkpoint obligatoryjny — bramka 4)

**Cel:** ustalić 11 elementów pisma i uzyskać **zatwierdzenie operatora** = warunek wejścia do M2–M6.

**Metodyka — dlaczego brief jest checkpointem ludzkim.** Pismo zmienia sytuację prawną klienta nieodwracalnie. Decyzja, *co* i *do kogo* wnosimy oraz *jaki cel strategiczny* realizujemy, należy do operatora (radcy/adwokata prowadzącego) — nie do agenta. Brief jest **ostatnim punktem kontroli ludzkiej** przed maszynową produkcją pisma. Agent przygotowuje 11 elementów; operator je zatwierdza lub koryguje.

```
11 ELEMENTÓW BRIEFU (obligatoryjne):
 1. STRONA WNOSZĄCA:       kto składa (powód / pozwany / interwenient / pełnomocnik)
 2. ADRESAT:               do kogo (sąd / organ / strona) — pełna nazwa + adres
 3. SYGNATURA:             sygnatura sprawy + oznaczenie postępowania
 4. PRZEDMIOT PISMA:       co wnosimy / żądamy (1-zdaniowe sformułowanie)
 5. LINIA WIODĄCA:         oś argumentacyjna (1 zdanie — synteza z vault/strategia)
 6. NAJWAŻNIEJSZY DOWÓD:   kluczowy środek dowodowy per linia + pinpoint
 7. TERMIN ZŁOŻENIA:       deadline + sposób doręczenia
 8. REŻIM I WYMAGANIA:     formalne wymagania pisma per typ i reżim
 9. OGRANICZENIA:          limity stron / opłata sądowa / inne ograniczenia formalne
10. ELEMENTY FAKULTATYWNE: petitum ewentualne / wnioski dowodowe uzupełniające
11. CEL STRATEGICZNY:      co osiągamy pismem (zamknięcie etapu / otwarcie nowego)

+ ZATWIERDZENIE OPERATORA (danaco-tool-hub-brief):
    brak zatwierdzenia = etap WSTRZYMANY (agent NIE generuje pisma bez briefu)
    po zatwierdzeniu: brief → vault.redakcja.brief jako źródło prawdy
```

**Narzędzia:** `danaco-tool-sprawa-projekcja` (READ), `danaco-tool-sprawa-odczytaj` (READ), `danaco-tool-hub-brief` (CHECKPOINT operatora), `danaco-tool-gate-audyt` (bramka 4).
**Bramki:** **4** (formalia i brief — Wysoka).

---

#### M2 — Warstwa językowa (most argumentacyjny P5 + eliminacja hedgingu — bramka 6)

**Cel:** **przekuć schematyczny materiał vault w pełne akapity wywodu** — zbudować most argumentacyjny (5 funkcji zdania), wyeliminować hedging, doprowadzić tekst do poziomu **elitarnego**. M2 jest **silnikiem transformacji** etapu: kotwica → akapit, telegram → proza.

**Osiem zasad Legal Style wcielonych w transformację** (każda = operacja redakcyjna na materiale vault):

```
1. Funkcja przed formą          → zdanie bez funkcji usuwane, nie redagowane
2. Most argumentacyjny          → kotwica 5-elem. → teza→fakt→dowód→norma→wykładnia→subsumpcja→skutek
3. Stanowczość z materiału      → siła z pinpointów (k. …), nie z przymiotników
4. Precyzja ponad ozdobność     → cięcie pustych wzmocnień; rozbudowa tylko gdy wymaga argumentacja
5. Prowenancja / zakaz fikcji   → norma/sygnatura WYŁĄCZNIE z vault.ratio (LEX); luka = jawne oznaczenie
6. Źródło staje się argumentem  → para WSKAZUJE+POPIERA wpleciona w akapit jako praca procesowa
7. Antycypacja kontrargumentu   → vault.sad (próby obalenia) → akapit polemiczny z wyprzedzeniem
8. Jawność ryzyka               → vault.akta luki → „Z ostrożności… ryzyko ogranicza…"
```

**MOST ARGUMENTACYJNY — 5 funkcji zdania (P5):**

```
USTALA:              fakt / twierdzenie jako przesłanka
                     FORMAT: "[podmiot] [czynność_dokonana]" — bez hedgingu
                     ZAKAZ: "wydaje się", "można twierdzić", "być może", "podnieść należy"

WSKAZUJE NORMĘ:      przepis + art./§/pkt + tekst normy + wersja temporalna
                     [sprzężone z bramką 8: norma EXACTE z bazy 1:1]
                     FORMAT: "Zgodnie z art. [X] § [Y] [ustawa]: «[brzmienie]»"

POPIERA AUTORYTETEM: orzeczenie SN/SA/NSA/TK/ETPC z RATIO DECIDENDI (pinpoint)
                     [sprzężone z bramką 8: orzeczenie istnieje 1:1 w bazie]
                     FORMAT: "Jak wskazał [SN/SA/NSA] w wyroku z [data], sygn. [X]: «[ratio]»"
                     VERBATIM: ratio decidendi NIE parafrazować

KWALIFIKUJE:         subsumpcja — podciągnięcie faktu pod normę potwierdzoną autorytetem
                     FORMAT: "Skoro [fakt] i skoro [norma], uznać należy, że [skutek]"

WNIOSKUJE:           skutek prawny — stanowczo, bez warunkowania
                     FORMAT: "[Żądanie] jest zatem uzasadnione / zasługuje na uwzględnienie"
                     ZAKAZ: "może zasługiwać", "wydaje się, że powinno"
```

> **P5 — dlaczego rozbicie monolitu na dwa człony.** Stary format „NORMA→FAKT→SUBSUMPCJA→WNIOSEK" traktował normę i jej autorytet jako jedno. W praktyce sądowej **norma bez autorytetu jest słaba** (sąd może ją czytać inaczej), a **autorytet bez normy jest pusty** (orzeczenie bez przepisu nie wiąże). Rozdzielenie na **WSKAZUJE NORMĘ** (co stanowi prawo) i **POPIERA AUTORYTETEM** (jak prawo jest rozumiane przez SN/sądy) czyni każdy człon osobno **weryfikowalnym bramką 8** — i obala obie typowe słabości naraz.
>
> **ROZJAZD KONTRAKT↔STYL — FIX:** narzędzie `danaco-tool-styl-*` musi traktować `{WSKAZUJE_NORMĘ, POPIERA_AUTORYTETEM}` jako **obowiązkowe** jednostki wywołania (nie opcjonalne). Brak jednego z członów = FAIL warstwy językowej (nie ostrzeżenie).

**ELIMINACJA HEDGINGU (rejestr ekspercki):**

```
"wydaje się"      → "jest" / "wynika"
"można twierdzić" → "[podmiot] twierdzi" (stanowcze)
"być może"        → usunąć lub przeformułować jako pewność (albo usunąć tezę)
"należy wskazać"  → usunąć prefiks, podać treść bezpośrednio
"warto zauważyć"  → usunąć prefiks, podać treść
OBOWIĄZEK: stanowcza teza + norma + autorytet + skutek — bez łańcucha warunkowań
```

**MIKROREDAKCJA 5-POZIOMOWA:**

```
SUROWY:    treść merytoryczna bez formy (notatka agenta)
BAZOWY:    poprawna gramatyka + kompletne zdania + spójniki
STANDARD:  spójna argumentacja + właściwy rejestr prawniczy
EKSPERT:   precyzja terminologiczna + zbudowany most argumentacyjny
ELITARNY:  płynność + siła przekonania + zero hedgingu + cytaty verbatim z pinpointem
CEL: zawsze ELITARNY (DO POPRAWY jeśli poniżej EKSPERT)
```

**Narzędzia:** `danaco-tool-styl-waliduj` (ANALIZA — standard + WSKAZUJE/POPIERA per zdanie), `danaco-tool-styl-diagnozuj` (ANALIZA — hedging, brak autorytetu), `danaco-tool-styl-most` (ANALIZA — kompletność mostu), `danaco-tool-gate-audyt` (bramka 6).
**Bramki:** **6** (warstwa językowa — Średnia/BLOKUJĄCA zależnie od kontekstu pisma).

---

#### M3 — Zarzuty zaskarżeniowe [WARUNKOWY — bramka 5]

**Warunek aktywacji:** pismo = środek zaskarżenia (apelacja / zażalenie / skarga kasacyjna / skarga do WSA lub NSA). **Jeśli nieaktywny → moduł POMINIĘTY, bramka 5 POMINIĘTA z jawną adnotacją** (NIE symuluje PASS).

**MACIERZ REŻIM × PODSTAWA ZASKARŻENIA (P6):**

```
REŻIM CYWILNY (KPC):
    art. 368 § 1 KPC — wymogi apelacji + art. 369 KPC (termin 2 tygodnie od doręczenia uzasadnienia)
    Podstawy (art. 368 § 1 pkt 2 KPC w zw. z art. 386 § 2):
      1. NIEWAŻNOŚĆ POSTĘPOWANIA (art. 379 KPC) — ZAWSZE PIERWSZA, badana z urzędu
         bezwzględna — powołanie choćby incydentalne = wystarczające
      2. NARUSZENIE PRAWA MATERIALNEGO:
         błędna wykładnia: sąd rozumie przepis inaczej niż wynika z treści
         błędne zastosowanie: sąd stosuje przepis do stanu, który go nie obejmuje
      3. NARUSZENIE PRAWA PROCESOWEGO + TEST KAUZALNOŚCI (wpływ na wynik)
         nie każde uchybienie = podstawa; musi mieć wpływ na rozstrzygnięcie
      4. BŁĄD W USTALENIACH FAKTYCZNYCH: sprzeczność z treścią zebranego materiału

REŻIM KARNY (KPK):
    art. 438 KPK — względne + art. 439 KPK — bezwzględne (ZAWSZE NA PIERWSZYM MIEJSCU)
      art. 439 KPK: bezwzględne przyczyny odwoławcze (np. nienależyta obsada sądu)
      art. 438 pkt 1: naruszenie prawa materialnego (gdy fakty ustalone trafnie)
      art. 438 pkt 2: naruszenie przepisów postępowania + test wpływu
      art. 438 pkt 3: błąd w ustaleniach faktycznych → nieprawidłowy wyrok
      art. 438 pkt 4: rażąca niewspółmierność kary (zarzut wymiaru)

REŻIM ADMINISTRACYJNY / SĄDOWOADMINISTRACYJNY (PPSA):
    art. 174 PPSA — podstawy skargi kasacyjnej do NSA:
      pkt 1: naruszenie prawa materialnego (błędna wykładnia / niewłaściwe zastosowanie)
      pkt 2: naruszenie przepisów postępowania — jeśli mogło istotnie wpłynąć na wynik
    art. 145 § 1 PPSA — skarga na decyzję / postanowienie (do WSA):
      pkt 1a: naruszenie prawa materialnego z wpływem na wynik
      pkt 1b: naruszenie procedury z wpływem na wynik
      pkt 1c: naruszenie dające podstawę wznowienia postępowania administracyjnego
```

**FORMAT 3-ELEMENTOWY ZARZUTU + CYTAT Z ZASKARŻONEGO:**

```
① NORMA NARUSZONA:
    precyzyjny przepis (art./§/pkt/zdanie — bez skrótów, bez parafraz)
    WSKAZUJE_NORMĘ: przepis + brzmienie + wersja temporalna (jak w M2)

② SPOSÓB NARUSZENIA:
    "[Sąd / organ] naruszył art. [X] przez [błędną wykładnię / niezastosowanie /
     zastosowanie mimo braku przesłanek / pominięcie bez uzasadnienia]"

③ CYTAT Z ZASKARŻONEGO (R3 — PINPOINT-ADWERSARYJNY):
    verbatim fragment wyroku / uzasadnienia wykazujący naruszenie
    FORMAT: "[Sąd] stwierdził/orzekł: «[verbatim]» — uzasadnienie str. [X], akapit [Y]"
    ZASADA: brak pinpointu = zarzut PROCESOWO BEZBRONNY
            (str. przeciwna: "tego nie stwierdzono / wyrwane z kontekstu")

+ WPŁYW NA WYNIK:
    "Naruszenie miało istotny/bezpośredni wpływ na wynik sprawy, albowiem
     [gdyby nie naruszenie, wynik byłby X]"
```

**HIERARCHIA ZARZUTÓW (obligatoryjna kolejność w piśmie):**

| Reżim | Kolejność |
|---|---|
| KPC | nieważność (art. 379) → prawo materialne → prawo procesowe → fakty |
| KPK | art. 439 (bezwzględne) → 438 pkt 1 → pkt 2 → pkt 3 → pkt 4 |
| PPSA | art. 174 pkt 1 (prawo materialne) → pkt 2 (procedura z testem wpływu) |

> **Dlaczego ta kolejność.** Nieważność i bezwzględne przyczyny odwoławcze sąd bada **z urzędu** i mają skutek najdalej idący (uchylenie niezależnie od reszty) — dlatego idą pierwsze. Prawo materialne przed procesowym, bo gdy fakty ustalono trafnie, błąd materialny prowadzi wprost do zmiany wyroku, a procesowy wymaga jeszcze testu wpływu. Fakty na końcu, bo są najtrudniejsze do podważenia (swobodna ocena dowodów — art. 233 KPC).

**Narzędzia:** `danaco-tool-lex-szukaj` (READ), `danaco-tool-lex-pakiet` (READ — pakiet zaskarżeniowy), `danaco-tool-lex-wiernosc` (READ — cytat 1:1 + cytat zaskarżonego), `danaco-tool-gate-audyt` (bramka 5).
**Bramki:** **5** (zarzuty — KRYTYCZNA/Wysoka; POMINIĘTA z adnotacją jeśli nie środek zaskarżenia).

---

#### M4 — Zabezpieczenie roszczenia [WARUNKOWY — bramki 1, 2]

**Warunek aktywacji:** okoliczności faktyczne i prawne uzasadniają wniosek o zabezpieczenie. **Jeśli nieaktywny → bramki 1, 2 POMINIĘTE z adnotacją.**

```
PRZESŁANKI (art. 730¹ KPC — OBIE łącznie):
  1. UPRAWDOPODOBNIENIE ROSZCZENIA (niższy standard niż udowodnienie):
     "Roszczenie jest uprawdopodobnione, albowiem [fakty] wskazują na [norma + skutek]"
     — bez pełnej subsumpcji, lecz z podstawą
  2. INTERES PRAWNY w zabezpieczeniu:
     ryzyko niewykonalności orzeczenia (majątek zagrożony) /
     ryzyko istotnego utrudnienia (dłużnik zbywa majątek)

ZAKAZ ZASPOKOJENIA (art. 731 KPC) — granica konstytutywna:
  zabezpieczenie NIE może polegać na zaspokojeniu roszczenia
  wyjątek: alimenty, renta (art. 753, 754 KPC)
  weryfikacja obligatoryjna: czy wybrany sposób nie przekracza granicy

DOBÓR SPOSOBU (art. 747 KPC):
  majątek pieniężny → zajęcie rachunków / wierzytelności
  nieruchomości     → zakaz zbywania / hipoteka przymusowa
  ruchomości        → zajęcie ruchomości / opis i oszacowanie
  przedsiębiorstwo  → ustanowienie zarządcy

KALKULACJA OPŁATY (art. 69 UKSC):
  1/4 opłaty stosunkowej od wartości roszczenia (min. 30 zł, max 2 000 zł)
  wniosek razem z pozwem → brak osobnej opłaty; wniosek osobny → per art. 69 UKSC
```

**Narzędzia:** `danaco-tool-lex-szukaj` (READ), `danaco-tool-lex-pakiet` (READ — orzecznictwo per sposób), `danaco-tool-lex-wiernosc` (READ), `danaco-tool-gate-audyt` (bramki 1, 2).
**Bramki:** **1** (termin wniosku — KRYTYCZNA), **2** (pokrycie dowodowe — KRYTYCZNA); POMINIĘTE jeśli M4 nieaktywowany.

---

#### M5 — Generowanie i skład pisma (studio WYŁĄCZNIE tutaj — bramki 4, 6, 8)

**Cel:** produkcja artefaktu pisma na szablonie DOCX → PDF. **`danaco-tool-studio-analiza` wywoływane WYŁĄCZNIE w tym module.**

```
ZASADA WYŁĄCZNOŚCI STUDIO:
    danaco-tool-studio-analiza → WYŁĄCZNIE w M5 redakcji (żaden inny etap/moduł)
    cel: finalna analiza prawna scalająca WSZYSTKIE sekcje vault w jedną narrację pisma
    NIE DO: produkcji treści analitycznej na wcześniejszych etapach
```

**ARCHITEKTURA PISMA PEŁNEGO (A–G):**

```
A: OZNACZENIE SĄDU / ORGANU / ADRESATA (pełna nazwa + adres)
B: STRONY i ich oznaczenia (powód / pozwany / pełnomocnicy — dane z vault/case)
C: RODZAJ PISMA i sygnatura sprawy
D: WNIOSKI / ŻĄDANIA — PETITUM (precyzyjne, mierzalne, bez wieloznaczności)
   struktura: żądanie główne → żądanie ewentualne (jeśli aktywne) →
              wnioski dowodowe → wniosek o koszty (art. 98 KPC)
E: UZASADNIENIE — MOST ARGUMENTACYJNY (P5 — dwa człony per twierdzenie):
   CZŁON 1 — WSKAZUJE NORMĘ:      przepis + brzmienie + zakres + wersja temporalna
   CZŁON 2 — POPIERA AUTORYTETEM: orzeczenie / komentarz + ratio decidendi + pinpoint
   FORMAT: NIE monolit "NORMA→FAKT→SUBSUMPCJA→WNIOSEK"
           lecz: NORMA z AUTORYTETEM → FAKT z DOWODEM → KWALIFIKACJA → SKUTEK
   R3 PINPOINT-ADWERSARYJNY: każdy cytat autorytetu + każde twierdzenie sądu:
       FORMAT: "[podmiot] orzekł/wskazał: «[verbatim]» — sygn./str./akapit"
F: DOWODY i wnioski dowodowe (lista ze wskazaniem strony/dokumentu)
G: PODPIS i lista załączników

ARCHITEKTURA PISMA KRÓTKIEGO (A–D) — pisma incydentalne / wnioski / odpowiedzi:
A: nagłówek (sąd + strony + sygnatura)
B: petitum skrócony (żądanie w 1–2 akapitach)
C: uzasadnienie skrócone (most argumentacyjny — uproszczony, lecz kompletny)
D: podpis i załączniki
```

**Narzędzia:** `danaco-tool-studio-analiza` [WYŁĄCZNIE redakcja M5], `danaco-tool-studio-artefakt` (WRITE — DOCX na szablonie), `danaco-tool-docx-pdf` (WRITE — konwersja → PDF brandowany), `danaco-tool-gate-audyt` (bramki 4, 6, 8).
**Bramki:** **4** (formalia pisma), **6** (warstwa językowa finalna), **8** (wierność cytatu — Wysoka).

---

#### M6 — Doręczenia i e-składanie (bramka 1)

**Cel:** wybór kanału doręczenia, checklist formalna, rejestracja terminu potwierdzenia odbioru.

```
DOBÓR KANAŁU per reżim i typ adresata:
  e-Doręczenia (ustawa z 18.11.2020 o doręczeniach elektronicznych):
      obowiązkowe dla podmiotów publicznych (sądy, organy adm.)
      skrzynka adresata weryfikowana w rejestrze (PURDE/BAE)
  Portal Informacyjny / Sąd Online (sądy powszechne):
      upload przez system e-filing; potwierdzenie: urzędowe poświadczenie odbioru (UPO)
  EPU (Elektroniczne Postępowanie Upominawcze):
      wyłącznie elektroniczne postępowanie upominawcze (EPU — art. 505²⁸–505³⁷ KPC)
  Tradycyjne (poczta polecona za potwierdzeniem):
      gdy brak kanału elektronicznego lub adresat to osoba fizyczna bez skrzynki

CHECKLIST PRZED WYSYŁKĄ (obligatoryjna):
  [ ] Pismo kompletne (A–G lub A–D) — wszystkie sekcje obecne
  [ ] Podpis (kwalifikowany podpis elektroniczny lub odręczny)
  [ ] Opłata sądowa uiszczona (dowód wpłaty / e-płatność — per bramka 1)
  [ ] Liczba egzemplarzy: oryginał + odpisy dla każdej strony + sąd (art. 128 KPC)
  [ ] Załączniki wymienione w G i fizycznie dołączone

REJESTRACJA DORĘCZENIA:
  → danaco-tool-doreczenia-rejestr: data wysyłki + kanał + adresat + status
  → termin potwierdzenia odbioru + wpis do harmonogramu procesowego
  → alert operatora gdy brak UPO po 14 dniach (domniemanie doręczenia)
```

**Narzędzia:** `danaco-tool-doreczenia-pakiet` (READ), `danaco-tool-doreczenia-rejestr` (WRITE), `danaco-tool-terminy-rejestr` (WRITE), `danaco-tool-gate-audyt` (bramka 1).
**Bramki:** **1** (termin doręczenia — KRYTYCZNA).

---

### 4. FINAŁ DANACOGATE 0–9 (po M5, przed eksportem) — JEDYNE miejsce pełnego re-audytu

Po M5, gdy pismo jest gotowe, orchestrator uruchamia **pełny re-audyt wszystkich dziesięciu bramek**. To jedyne miejsce w całym pipeline, gdzie stosowany jest komplet 0–9.

| Nr | Przedmiot | Waga | Stosowane do | Przy FAIL |
|---|---|---|---|---|
| 0 | Reżim i dopuszczalność pisma | KRYTYCZNA | typ pisma + adresat | STOP |
| 1 | Terminy (deadline + doręczenie) | KRYTYCZNA | termin złożenia | STOP eksportu |
| 2 | Pokrycie dowodowe (teza → dowód → pinpoint) | KRYTYCZNA | każda teza | STOP eksportu |
| 3 | Prowenancja LEX (każdy cytat = wywołanie bazy 1:1) | BLOKUJĄCA | normy + orzeczenia | BLOKADA PDF |
| 4 | Formalia i zgodność z briefem | Wysoka | brief (11 elem.) | retry agenta |
| 5 | Zarzuty zaskarżeniowe | KRYTYCZNA/Wysoka | środki zaskarżenia | retry / STOP [POMINIĘTA jeśli N/A] |
| 6 | Warstwa językowa + most argumentacyjny | Średnia/BLOKUJĄCA | uzasadnienie | retry / blokada |
| 7 | Spójność grafu sprawy | Wysoka | cała treść | retry agenta |
| 8 | Wierność cytatu (WSKAZUJE + POPIERA) | Wysoka | per cytat | retry agenta |
| 9 | Synteza — werdykt zbiorczy | — | wynik zbiorczy | — |

#### BRAMKA JAKOŚCI WYJŚCIA — transformacja telegramu w prozę (warunek bramki 6)

Bramka 6 (warstwa językowa) jest **bramką jakości wyjścia transformacji**. Poza wymogiem mostu i poziomu ≥ EKSPERT, weryfikuje **fundamentalny warunek rdzenia etapu**:

```
WARUNEK BRAMKI 6 (transformacja):
  Każda istotna teza / kotwica / hipoteza z vault MUSI być przetworzona w AKAPIT WYWODU
  z domkniętym mostem (norma → fakt → dowód → kwalifikacja → skutek).
  ZERO surowych wypunktowań w uzasadnieniu (sekcja E pisma A–G / sekcja C pisma A–D).

  ZAKAZANE w uzasadnieniu (= FAIL bramki 6 → DO POPRAWY):
    ✗ surowa kotwica 5-elementowa wklejona z vault (NORMA/PRÓG/FAKT/DOWÓD/SKUTEK jako lista)
    ✗ wypunktowana lista tez zamiast ciągłych akapitów
    ✗ fragment telegramu / identyfikator kotwicy (np. „K1") / skrót roboczy w treści
    ✗ „goły" cytat normy lub orzeczenia bez wplecenia w argument (zasada 6 Legal Style)
    ✗ poziom mikroredakcji < EKSPERT dla któregokolwiek akapitu uzasadnienia

  DOZWOLONE wyliczenia (NIE naruszają bramki 6):
    ✓ petitum (sekcja D) — numerowane żądania (wyliczenie procesowe, art. 187 KPC)
    ✓ lista dowodów / załączników (sekcja F, G) — wykaz z natury
    ✓ zarzuty zaskarżeniowe (sekcja po M3) — numerowane, lecz KAŻDY rozpisany z mostem i wpływem

  POMIAR: danaco-tool-styl-waliduj per akapit uzasadnienia → poziom + obecność mostu;
          danaco-tool-styl-most → kompletność (WSKAZUJE+POPIERA) per twierdzenie;
          mapowanie pokrycia: każda teza linii wiodącej ↔ co najmniej jeden akapit E.
```

> **Dlaczego to jest bramka, nie zalecenie.** Wcześniejsze etapy świadomie produkują telegram — to ich
> mocna strona (szybkość, audytowalność). Gdyby redakcja przepuściła ten telegram do pisma, sąd
> otrzymałby notatkę roboczą, a nie wywód: zdania bez funkcji, tezy bez subsumpcji, cytaty bez pracy
> procesowej. Bramka 6 jest **punktem, w którym schematyczny materiał staje się prozą** — i dlatego
> jej naruszenie zawraca pismo do poprawy, niezależnie od poprawności pozostałych bramek.

**Worked example transformacji** (kotwica K1 → pełny akapit z mostem i autorytetem) — patrz [`stages/redakcja/modules/danaco-mod-jezyk.md`](../stages/redakcja/modules/danaco-mod-jezyk.md) (sekcja „WORKED EXAMPLE"); złożenie wielu tez w ciągłą sekcję E — [`stages/redakcja/modules/danaco-mod-pismo.md`](../stages/redakcja/modules/danaco-mod-pismo.md).

**WYNIKI FINAŁU:**

```
DOPUSZCZONE → eksport KANAŁ 1 (PDF brandowany) + KANAŁ 2 (vault/index/log)
DO POPRAWY  → orchestrator wskazuje: etap do zawrócenia + konkretne korekty + lista pinpointów
              → ponowny finał Gate po poprawkach
ZABLOKOWANE → STOP / brak PDF / error_log do danaco-log (NIGDY do PDF)
              → paczka vault/index/log z error_log per bramka

ZASADA CZYSTOŚCI: PDF czysty ALBO nieobecny — NIGDY z błędami.
ZASADA POMINIĘTA: bramka bez danych = status POMINIĘTA + jawna adnotacja przyczyny;
                  NIE symuluje PASS. POMINIĘTA × bramka KRYTYCZNA = flaga dla operatora.
```

> **Dlaczego pełny re-audyt dopiero tu.** Wcześniejsze etapy stosują bramki **przyrostowo** (podzbiór per moduł) — bo testują *fragmenty*. Dopiero gotowe pismo można ocenić *jako całość*: czy reżim wciąż się zgadza (0), czy żaden termin nie upłynął w trakcie produkcji (1), czy każda teza ma pokrycie (2), czy każdy cytat pochodzi z bazy (3). Finał jest **ostatnią linią obrony** przed wypuszczeniem wadliwego pisma — i dlatego nie zna kompromisu.

---

### 5. Specyfikacja wyjścia (delegatura bazowa)

```
danaco-agent-vault (sekcja: redakcja):
    brief:       {11 elementów + status_zatwierdzenia: operator}
    artefakty:   [{typ: A-G|A-D, plik_pdf, data, kanał_doreczenia}]
    doreczenie:  {kanał, data_wysylki, termin_potwierdzenia}
    meta:        {timestamp, agent: danaco-agent-redakcja, wywołanie: bazowe, hash}

danaco-vault  → nowa wersja (nowy timestamp eksportu) — zapis WYŁĄCZNIE orchestrator
danaco-log    → wpis(zakres, artefakty, wynik_gate: DOPUSZCZONE|DO_POPRAWY|ZABLOKOWANE, wykonawca)

Artefakt PDF (autor: agent — STAN 1; lub orchestrator-za-agenta — STAN 2):
    Pismo procesowe A–G lub A–D (papier brandowy operatora)
    Zasada czystości: PDF czysty ALBO nieobecny — NIGDY z błędami
```

### 6. Bramki finalne (delegatura bazowa)

Wszystkie bramki **0–9** w audycie finalnym (jedyne miejsce pełnego re-audytu — patrz sekcja 4).

---

## CZĘŚĆ II — DELEGATURA DELTA ETAPU

### 7. Warunek wejścia (delta)

Orchestrator wywołuje: `delta`. Agent identyfikuje wymagane pismo na podstawie zapalnika i wyników pozostałych etapów delta.

### 8. KROK 0 — OBOWIĄZKOWY

```
1. READ danaco-vault (sekcja: redakcja) — poprzedni wynik
2. READ wyniki poprzednich etapów delta (danaco-agent-vault-delta)
3. IDENTYFIKACJA wymaganego pisma (zapalnik OTWARTY — klasy poniżej to przykłady):
   NOWY DOKUMENT (klasy A/B):  odpowiedź na pismo / stanowisko / wniosek
   WYROK NIEKORZYSTNY (klasa C): apelacja / skarga kasacyjna / skarga do WSA
   POSTANOWIENIE:               zażalenie / wniosek o zmianę zarządzenia
   STAGNACJA (klasa E):         skarga na przewlekłość / ponaglenie (art. 37 KPA)
   WĄTEK RÓWNOLEGŁY (klasa D):  pismo per wątek (jeśli wymagane)
```

> **Twardy warunek powrotu do akt (R6):** jeśli zapalnik wprowadza okoliczność o źródle w aktach, dotykającą treści przyszłego pisma (filtr relacyjny TRUE), KROK 0 obejmuje obligatoryjny powrót do akt (pdf-tekst + ocr + ponowna analiza) PRZED redakcją. Decyzja twarda, nie uznaniowa.

### 9. Zadania delta

**ZAWSZE — pełny pipeline redakcji per typ pisma:**

```
M1 (brief delta): cel + środek + podstawy + termin (uproszczony) + ZATWIERDZENIE operatora
M2 (warstwa językowa) — standard elitarny bez kompromisu
M3 (zarzuty) — jeśli środek zaskarżenia [POMINIĘTY jeśli N/A]
M4 (zabezpieczenie) — jeśli okoliczności uzasadniają [POMINIĘTY jeśli N/A]
M5 (generowanie pisma A–G lub A–D)
M6 (doręczenia)
FINAŁ DanacoGate 0–9 (pełny — jak w biegu bazowym)

IF nowe okoliczności NIE wymagają pisma:
    → UTRZYMAJ (brak artefaktu PDF per ten etap)
    → wpis w danaco-log: "delta analityczna — pismo niewymagane po [zapalnik]"
    Orchestrator decyduje na podstawie wyników etapów delta.
```

### 10. Vault roboczy delta

`danaco-agent-vault-delta` — WRITE, sekcja: `redakcja` per sesja delta.

### 11. Wynik delta

| Kwalifikacja | Warunek |
|---|---|
| `UTRZYMAJ` | Nowe okoliczności nie wymagają pisma (delta analityczna bez PDF) |
| `UZUPEŁNIJ` | Nowe pismo per zapalnik (pełny pipeline + finał DanacoGate 0–9) |

---

## 12. POWIĄZANIA (nazwy kanoniczne)

- **Poprzedni etap (po PASS):** [`danaco-contract-sad.md`](danaco-contract-sad.md) — dostarcza `proof_przejscia_PASS`.
- **Źródła wejścia:** `danaco-contract-strategia.md` (linia + armata), `danaco-contract-ratio.md` (subsumpcja + orzecznictwo), `danaco-contract-akta.md` (mapa dowodowa).
- **Master (finał Gate, kanały, eksport):** [`danaco-contract-orchestrator.md`](danaco-contract-orchestrator.md) — SEKCJA 2 (DanacoGate), SEKCJA 5 (Artefakty/kanały), SEKCJA 6 (Pliki prawdy).
- **Wzorzec:** [`_schema.md`](_schema.md) — struktura dual-delegatura.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
