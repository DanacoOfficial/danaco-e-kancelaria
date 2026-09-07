---
name: dwie-sciezki-wywolania
description: >-
  Wykład cross-etapowy dla orchestratora i agentów o dwutorowości systemu: BIEG
  BAZOWY (nowa sprawa, budowa od zera) vs DELTA (sprawa w toku, rewizja)
  na wspólnej infrastrukturze vault/index/log i tych samych
  bramkach 0–9. Opisuje trzy ścieżki routingu (bazowa/delta/pojedynczy etap),
  kontrakt dual-delegatura
  (Część I i II w jednym pliku), pięć trybów wyniku delty
  (UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE R5), obowiązkowy KROK 0 i
  twardy warunek powrotu do akt R6 z filtrem relacyjnym.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning cross-etapowy — Dwie ścieżki wywołania: BIEG BAZOWY vs DELTA

> Dokument metodyczny dla **orchestratora i wszystkich agentów**. Uczy fundamentu
> dwutorowości systemu: **BIEG BAZOWY** (nowa sprawa, budowa od zera) vs **DELTA** (sprawa
> w toku, rewizja przyrostowa) — jedna infrastruktura, dwa różne sposoby myślenia.
> Wyjaśnia kontrakt **dual-delegatura** (1 dokument, 2 części) i mówi precyzyjnie:
> co leży gdzie, kiedy aktywuje się która delegatura i jak agent zmienia tryb
> poznawczy między konstrukcją a rewizją.

---

## 1. Dlaczego prawnik myśli inaczej przy pozwie, a inaczej przy reakcji

Sporządzanie pozwu i reagowanie na pismo przeciwnika to **dwie różne czynności
intelektualne**. Przy pozwie dominuje **konstrukcja**: z niczego (poza aktami i prawem)
zbudować spójną linię od normy do skutku. Przy reakcji na wyrok, pismo przeciwnika
czy stagnację sądu dominuje **rewizja**: sprawdzić, czy nowa okoliczność nie burzy
fundamentu, który już zbudowano — i zareagować **chirurgicznie**, nie przepisując
całości.

System Danaco operacjonalizuje tę różnicę jako **dwie ścieżki wywołania**:

```
   BIEG BAZOWY                          DELTA
   ───────────                          ─────
   sprawa świeża                        sprawa w toku + ZAPALNIK
   buduj stan OD ZERA                   pracuj PRZYROSTOWO wzgl. zapisu
   dominanta: KONSTRUKCJA               dominanta: REWIZJA
   nie ma się do czego odnieść          odnosisz się do poprzedniego wyniku
   (poza aktami i prawem)
```

> **Teza:** To ten sam agent, ten sam etap, ta sama metodyka prawnicza. Zmienia się
> wyłącznie **punkt wyjścia** (pusto vs zapisany wynik) i **cel poznawczy**
> (zbudować vs zweryfikować).

---

## 2. Jedna infrastruktura — różne wywołanie

Najważniejsza zasada architektoniczna: **BIEG BAZOWY i DELTA dzielą całą infrastrukturę**.

```
                ┌─────────────────────────────────────────────┐
   BAZOWY ─┐    │  WSPÓLNA INFRASTRUKTURA                     │
           ├───►│  • danaco-vault / danaco-index / danaco-log │
   DELTA ──┘    │  • te same narzędzia MCP (danaco-tool-*)    │
                │  • te same bramki DanacoGate 0–9            │
                │  • ta sama sekwencja pipeline               │
                │   case→akta→ratio→strategia⇄sad→redakcja   │
                └─────────────────────────────────────────────┘
                            │
                 różni je WYŁĄCZNIE:
                 ── DELEGATURA kontraktu (CZĘŚĆ I / CZĘŚĆ II)
                 ── punkt wyjścia (pusty vault / zapisany wynik)
```

Sekwencja pipeline jest **identyczna** dla obu ścieżek. Delta NIE ma osobnego, krótszego
pipeline — wykonuje **pełny re-run** tej samej sekwencji, tylko w trybie rewizji.
Dlaczego pełny? Bo nie wiemy z góry, gdzie nowy fakt uderzy: drobiazg w aktach może
obalić kotwicę w ratio, ta wywróci prognozę w strategii, a to zmieni całe pismo.
Selektywny re-run grozi niespójnością (kotwica wisząca w próżni). Szczegóły dynamiki
delty — w [`stages/delta/learning/delta-overview.md`](../stages/delta/learning/delta-overview.md).

---

## 3. Trzy ścieżki routingu (orchestrator-router)

W praktyce orchestrator rozpoznaje **trzy** warianty wywołania. BIEG BAZOWY i DELTA to dwa
pełne pipeline'y; trzeci to wywołanie pojedynczego etapu (które samo w sobie jest
bazowe albo delta na poziomie jednego etapu).

```
ŚCIEŻKA 1 — BAZOWA (pełny pipeline, nowa sprawa)
    Warunek: brak vault sprawy → inicjacja danaco-tool-sprawa-init
    Kontrakt: każdy etap → CZĘŚĆ I (delegatura bazowa)

ŚCIEŻKA 2 — DELTA (pełny re-run, sprawa w toku + zapalnik)
    Warunek: vault istnieje + wykryty zapalnik (danaco-delta)
    Kontrakt: każdy etap → CZĘŚĆ II (delegatura delta)

ŚCIEŻKA 3 — POJEDYNCZY ETAP (parametr "etap: [nazwa]")
    IF vault.[etap] nie istnieje → wywołanie bazowe (CZĘŚĆ I)
    IF vault.[etap] istnieje     → wywołanie delta  (CZĘŚĆ II)
    Eksport: częściowy + OBLIGATORYJNA adnotacja "etap pojedynczy — brak pipeline"
```

> **Reguła brzegowa.** Eksport pojedynczego etapu **musi** nieść adnotację o braku
> pełnego pipeline — operator nie może omyłkowo potraktować wyniku jednego etapu jak
> kompletnej analizy sprawy. To zabezpieczenie przed fałszywym poczuciem kompletności.

Selekcja kontraktu (mapa decyzyjna orchestratora):

```
bazowe + etap operacyjny   → danaco-contract-[etap] CZĘŚĆ I
delta  + etap operacyjny   → danaco-contract-[etap] CZĘŚĆ II
kompetencje orchestratora  → danaco-contract-orchestrator
```

---

## 4. Kontrakt dual-delegatura — co gdzie leży

Inwariant naczelny systemu:

```
1 KONTRAKT  =  1 AGENT  =  1 ETAP  =  1 DOKUMENT z 2 DELEGATURAMI
              ────────────────────────────────────────────────
              CZĘŚĆ I  — delegatura BAZOWA (nowa sprawa)
              CZĘŚĆ II — delegatura DELTA  (sprawa w toku, danaco-delta)
```

Każdy plik `danaco-contract-[etap].md` zawiera **obie części**. Orchestrator aktywuje
jedną z nich, nadając wywołanie `bazowe` albo `delta`. Oto **mapa zawartości** — co
fizycznie leży w której części:

### 4.1 CZĘŚĆ I — DELEGATURA BAZOWA (budowa)

```
① Warunek wejścia (bieg bazowy)
② Specyfikacja wejścia (z promptu / z VPS / inicjacja sprawy)
③ Moduły operacyjne M1…MN
     per moduł:  Cel · Skille · Narzędzia · Bramki
④ Specyfikacja wyjścia (danaco-agent-vault + index + wkład do PDF)
⑤ Bramki finalne delegatury bazowej (tabela: nr / przedmiot / waga)
```

Charakter: **konstrukcyjny**. Agent buduje wynik od zera, moduł po module, z bramką
audytu per-moduł (fail-fast).

### 4.2 CZĘŚĆ II — DELEGATURA DELTA (rewizja)

```
① Warunek wejścia (delta)
② KROK 0 (OBOWIĄZKOWY): READ poprzedniego wyniku + opis zapalnika
③ TWARDY WARUNEK POWROTU DO AKT (if/then — NIE uznanie agenta)
④ Zadania delta per moduł (WERYFIKACJA, nie budowa od zera)
⑤ Wyniki delta: UTRZYMAJ / KORYGUJ / UZUPEŁNIJ / DODATKOWY / WYCOFANIE
⑥ Vault roboczy: danaco-agent-vault-delta (WRITE, per sesja delta)
⑦ Bramki finalne delegatury delta (na sekcjach ZMIENIONYCH)
```

Charakter: **rewizyjny**. Agent NIE zaczyna od pustej kartki — czyta swój poprzedni
wynik (KROK 0), konfrontuje go z zapalnikiem i orzeka tryb wyniku.

---

## 5. Pięć trybów wyniku delty (R5 — WYCOFANIE jako piąty tryb)

Delta każdego etapu kończy się jednym z **pięciu** werdyktów:

| Tryb | Znaczenie | Kiedy |
|---|---|---|
| **UTRZYMAJ** | poprzedni dorobek broni się bez zmian | zapalnik nie dotyka tej warstwy |
| **KORYGUJ** | element wymaga poprawy (chirurgicznie) | nowa okoliczność osłabia ogniwo |
| **UZUPEŁNIJ** | dorobek poprawny, ale niepełny | zapalnik dodaje fakt/dowód do uwzględnienia |
| **DODATKOWY** | potrzebny nowy wątek/element | np. wątek zaskarżenia po wyroku |
| **WYCOFANIE (R5)** | linię/element trzeba wycofać | fundament obalony — utrzymanie szkodzi |

> **Dlaczego WYCOFANIE to osobny, piąty tryb.** UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY
> zakładają, że dotychczasowa linia **przetrwa w jakiejś formie**. Czasem jednak nowa
> okoliczność (np. prawomocny wyrok przesądzający odwrotnie kwestię prejudycjalną)
> sprawia, że **trzymanie się linii szkodzi sprawie**. WYCOFANIE to odwaga przyznania,
> że dalsza obrona danego elementu jest przeciwskuteczna — to nie porażka, lecz
> rzetelność. R5 nadaje tej decyzji rangę formalnego trybu, nie uznaniowego odstępstwa.

---

## 6. KROK 0 i twardy warunek powrotu do akt (R6)

### 6.1 KROK 0 — obowiązkowy READ przed jakąkolwiek rewizją

W delcie agent **najpierw czyta** swój poprzedni wynik i opis zapalnika, dopiero potem
rewiduje. Pominięcie KROKU 0 = rewizja w ciemno, bez wiedzy, co właściwie weryfikujemy.

### 6.2 Twardy warunek powrotu do akt — decyzja IF/THEN, nie uznanie

Czy nowy fakt wymaga powrotu do etapu akta (ponownej rekonstrukcji stanu faktycznego),
rozstrzyga **twardy warunek** — sztywna reguła if/then zapisana w kontrakcie, **nie
swobodne uznanie agenta**:

```
R6 — TWARDY WARUNEK POWROTU DO AKT (v2 + filtr relacyjny):
    IF zapalnik wprowadza nowy FAKT lub DOWÓD
       AND fakt/dowód jest RELACYJNIE powiązany z osią sprawy
    THEN powrót do akt OBLIGATORYJNY (KORYGUJ/UZUPEŁNIJ akta → re-run w dół)
    ELSE akta UTRZYMAJ — rewizja zaczyna się od właściwej warstwy
```

> **Dlaczego twardy warunek, a nie uznanie.** Gdyby decyzja o powrocie do akt była
> uznaniowa, agent pod presją czasu pomijałby ją „bo to drobiazg" — a drobiazg w
> aktach obala kotwicę. Sztywne if/then **wymusza** powrót zawsze, gdy spełnione są
> przesłanki, niezależnie od oceny pracochłonności. Filtr relacyjny (v2) zawęża to
> do faktów **faktycznie** dotykających osi — nie każda nowa kartka wywraca sprawę.

---

## 7. Mentalna lista kontrolna ścieżki (orchestrator + agent)

```
  ORCHESTRATOR — przed delegacją:
  [ ] Która ścieżka? bazowa / delta / pojedynczy etap      → router §3
  [ ] Vault istnieje? (rozstrzyga bieg bazowy vs delta)
  [ ] Delta: czy wykryto i opisano zapalnik?
  [ ] Pojedynczy etap: adnotacja "brak pipeline" gotowa?

  AGENT — po otrzymaniu delegacji:
  [ ] Którą część kontraktu wykonuję? (CZĘŚĆ I / CZĘŚĆ II)
  [ ] DELTA: wykonałem KROK 0 (READ + zapalnik)?           → §6.1
  [ ] DELTA: sprawdziłem twardy warunek powrotu do akt?    → §6.2 / R6
  [ ] DELTA: orzekłem tryb wyniku?                         → §5 (5 trybów)
  [ ] BIEG BAZOWY: buduję moduł po module z bramką per-moduł?
```

---

## Powiązania

- Poprzednio: [`segregacja-narzedzi.md`](segregacja-narzedzi.md)
- Dalej: [`regula-3-strike.md`](regula-3-strike.md) → [`system-bramek-0-9.md`](system-bramek-0-9.md)
- Wzorzec kontraktu: [`../contracts/_schema.md`](../contracts/_schema.md)
- Dynamika delty: [`../stages/delta/learning/delta-overview.md`](../stages/delta/learning/delta-overview.md) ·
  [`../stages/delta/learning/twardy-warunek-akt.md`](../stages/delta/learning/twardy-warunek-akt.md)
- Routing: [`../orchestrator/routing.md`](../orchestrator/routing.md)
- Indeks learning: [`_index.md`](_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
