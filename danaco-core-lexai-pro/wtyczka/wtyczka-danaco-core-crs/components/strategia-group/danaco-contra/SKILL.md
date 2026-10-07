---
name: danaco-contra
user-invocable: false
description: >-
  Komponent kontrargumentacyjny M1 etapu strategia, otwierający oś defensywno-ofensywną. Dla każdej linii strony przeciwnej buduje kontrargument w sześciu wymiarach (faktyczny, prawny, dowodowy, proceduralny, konstytucyjny, strategiczny), z ripostą, oceną ryzyka i mapowaniem ripost na kotwice w grafie sprawy (P6, R8/R9). Wytwarza ranking zagrożeń zasilający armatę (M2) i prognozę (M4). Pracuje pod bramką 7 spójności grafu; brak dekompozycji narracji daje status POMINIĘTA, nie symuluje PASS.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-contra

> Inwariant: **P6 — macierz reżim×podstawa** (rozszerzona o 6 wymiarów ataku) · graf sprawy (R8/R9 spójność) · bramka **7**

---

## Identyfikator kanonalny

`danaco-contra`

---

## Rola

Komponent kontrargumentacyjny etapu strategia: dla **każdej** linii argumentacyjnej strony przeciwnej buduje kontrargument w **sześciu wymiarach** (faktyczny, prawny, dowodowy, proceduralny, konstytucyjny, strategiczny), z ripostą i oceną ryzyka, mapuje je w grafie sprawy i wytwarza **ranking zagrożeń** zasilający armatę (M2) i prognozę pesymistyczną (M4).

> To **jedno zdanie roli** rozwinięte: `danaco-contra` jest pierwszym ogniwem strategii (M1). Otwiera oś defensywno-ofensywną — zanim system zbuduje własny cios (`danaco-armata`), musi wiedzieć, **co przeciwnik powie** i **na ilu niezależnych płaszczyznach da się go obalić**. Komponent nie produkuje pisma; produkuje **macierz wiedzy adwersaryjnej**, z której pozostałe moduły strategii czerpią cele i priorytety.

---

## Etap i moduł

Etap: `danaco-strategia` | Moduł: `danaco-mod-contra` (M1 z M5) | Bramka: **7**
Plik modułu: [`../../../stages/strategia/modules/danaco-mod-contra.md`](../../../stages/strategia/modules/danaco-mod-contra.md)

---

## Warunek aktywacji

**ZAWSZE** — w obu wywołaniach (bazowym i delta).

| Ścieżka | Aktywacja | Zakres |
|---|---|---|
| **BIEG BAZOWY** | ZAWSZE (pierwszy moduł strategii) | pełna macierz 6-wymiarowa dla **każdej** linii przeciwnika |
| **DELTA** | ZAWSZE | weryfikacja: czy zapalnik dodaje wymiar ataku, zmienia ripostę/ryzyko, przestawia ranking |

Brak warunku „pomijalności" co do **uruchomienia** komponentu. Pominięta może być wyłącznie pojedyncza komórka macierzy (wymiar `N/D`) — i to **z jawnym uzasadnieniem**, nigdy milcząco (patrz: Zasady specyficzne).

---

## Wywołanie

`danaco-contra` jest skillem domenowym wywoływanym przez **agenta etapu** `danaco-agent-strategia` jako **pierwszy** krok sekwencji M1→M5, po spełnieniu twardego warunku wejścia etapu (vault.ratio kompletny).

```
orchestrator ──deleguj(strategia, BAZOWE|DELTA)──▶ danaco-agent-strategia
   agent ── KROK M1 ──▶ danaco-contra
        READ  vault.akta.dekompozycja_narracji   (linie przeciwnika — 6-wym. analiza z akta)
        READ  vault.akta.mapa_dowodowa            (ciężar dowodu + luki)
        READ  vault.ratio.subsumpcja              (kotwice 5-elementowe → mapowanie ripost)
        READ  vault.ratio.orzecznictwo            (autorytety do riposty prawnej)
        FOR każda linia przeciwnika:
            FOR każdy z 6 wymiarów:  {atak, riposta, ryzyko_pct}  | N/D + uzasadnienie
        WRITE danaco-tool-sprawa-podgraf          (węzły kontrargumentów + krawędzie)
        WRITE danaco-agent-vault(strategia).kontrargumentacja
   agent ── bramka 7 ──▶ danaco-tool-gate-audyt   (spójność grafu)
   PASS → przekazanie rankingu do M2 (armata) i M4 (prognoza)
```

Komponent **nie jest** wywoływany bezpośrednio przez orchestratora — orchestrator deleguje etap, agent uruchamia komponent. Orchestrator dotyka produktu `danaco-contra` jedynie pośrednio (bramka 7 przez `danaco-tool-gate-audyt`, przesianie do `danaco-vault`).

---

## Wejście / Wyjście

### Wejście (READ)

| Źródło | Klucz | Po co |
|---|---|---|
| `vault.akta` | `dekompozycja_narracji` | linie argumentacyjne przeciwnika (produkt 6-wym. analizy narracji etapu akta) |
| `vault.akta` | `mapa_dowodowa` | ciężar dowodu + luki dowodowe (do riposty dowodowej) |
| `vault.ratio` | `subsumpcja` | kotwice 5-elementowe (NORMA/PRÓG/FAKT/DOWÓD/SKUTEK) — cel mapowania ripost |
| `vault.ratio` | `orzecznictwo` | autorytety (sygn. + teza + ratio decidendi) do riposty prawnej |

### Wyjście (WRITE → `danaco-agent-vault`, sekcja `strategia`)

```
kontrargumentacja:
    macierz_6w:   { faktyczny, prawny, dowodowy, proceduralny, konstytucyjny, strategiczny }
                  każdy wymiar: { atak_przeciwnika, riposta, ryzyko_pct, [N/D + uzasadnienie] }
    mapowanie:    riposta → id_kotwicy (vault.ratio) + id_wezla (graf sprawy)
    ranking_zagrozen: [ { wymiar, linia_id, waga, ryzyko_pct } ]   sort malejąco po (ryzyko × waga)
```

### Zależności

- **W górę:** wymaga ukończonego etapu `ratio` (subsumpcja + orzecznictwo) i sekcji `akta.dekompozycja_narracji`. Bez dekompozycji narracji przeciwnika bramka 7 → **POMINIĘTA** (jawna adnotacja), NIE symuluje PASS.
- **W dół:** `ranking_zagrozen` jest wejściem `danaco-armata` (wybór punktu nośnego) i `danaco-prognoza` (scenariusz pesymistyczny). `mapowanie` spina riposty z kotwicami ratio — utrzymuje spójność grafu (R8/R9). `danaco-trigger` (M3) otrzymuje ryzyka ripost jako dane do oceny ogniw obronnych linii wiodącej.

---

## Zasady specyficzne

1. **Sześć wymiarów to dyscyplina, nie ozdoba.** Argument przeciwnika jest konstrukcją wielopoziomową (fakt → norma → dowód → tryb → prawa stron → cel). Atak na jeden poziom zostawia pozostałe nietknięte. Macierz **zmusza** do sprawdzenia wszystkich sześciu — riposta faktyczna może paść pod nowym dowodem, ale riposta prawna i proceduralna stoją niezależnie.

   ```
   ARGUMENT PRZECIWNIKA
     ├─ FAKT ────────── czy zgodny z aktami?           → riposta faktyczna  (pinpoint W2)
     ├─ NORMA ───────── czy właściwa i dobrze czytana? → riposta prawna     (norma z LEX)
     ├─ DOWÓD ───────── czy ma pokrycie?               → riposta dowodowa   (art. 6 KC / 232 KPC)
     ├─ TRYB ────────── czy bez uchybień?              → riposta proceduralna (art. 162/379 KPC)
     ├─ PRAWA STRON ─── czy nie narusza Konstytucji?   → riposta konstytucyjna (art. 32/45)
     └─ CEL ─────────── co naprawdę chce osiągnąć?     → kontr-narracja     (neutralizacja)
   ```

2. **N/D ≠ pominięcie.** Wymiar bez zastosowania wymaga **jednozdaniowego uzasadnienia** (np. „KONSTYTUCYJNY — N/D: spór czysto kontraktowy, brak wzorca kontrolnego"). Milczące puste pole = FAIL bramki 7.

3. **Riposta wskazuje wymiar + konkret + skutek.** „Twierdzenie przeciwnika jest bezzasadne" to **brak** kontrargumentu. Poprawnie: wymiar (FAKTYCZNY) + konkret (rozbieżność z k. 47 akt) + skutek (fakt nieudowodniony → teza upada). Riposta bez pinpointu i podstawy = retoryka, nie strategia.

4. **Riposta dowodowa po stronie ciężaru.** Zanim zaproponujesz wniosek dowodowy lub zarzut „brak dowodu", sprawdź rozkład ciężaru dowodu (art. 6 KC, art. 232 KPC) — riposta „brak dowodu" działa **tylko**, gdy ciężar spoczywa na przeciwniku.

5. **Wymiar proceduralny — pułapka prekluzji (art. 162 KPC).** Uchybienie procesowe trzeba zastrzec do protokołu, inaczej zarzut przepada. Riposta proceduralna musi odnotować, czy zastrzeżenie zgłoszono; brak zastrzeżenia ≠ brak uchybienia, ale ≠ skuteczny zarzut.

6. **Ranking zagrożeń zasila M2 i M4.** Najgroźniejszy kontrargument przeciwnika (`ryzyko × waga` max) wskazuje: (a) gdzie `danaco-armata` musi uderzyć, jeśli to punkt nośny; (b) bazę scenariusza pesymistycznego `danaco-prognoza`. Ranking nie jest dokumentem dla operatora — jest **sterownikiem** kolejnych modułów.

7. **Każda riposta = węzeł grafu.** Kontrargument zmapowany jako węzeł (`danaco-tool-sprawa-podgraf`), riposta wskazuje kotwicę w `vault.ratio` (S1-A…). Węzeł-sierota (riposta bez kotwicy/krawędzi) = niespójność grafu = FAIL bramki 7 (R8/R9).

---

## Metodyka (learning) — jak myśleć jak prawnik na tym etapie

> **Kontrargumentacja to nie obrona — to mapa pola walki.** Praktyk nie pyta „jak odeprzeć ten argument", lecz „na ilu niezależnych płaszczyznach mogę go obalić i która jest najtańsza dowodowo". Im więcej niezależnych płaszczyzn, tym trudniej przeciwnikowi się obronić: musiałby wygrać na **każdej**, my — wystarczy, że wygramy na jednej. To asymetria, którą macierz 6-wymiarowa systematyzuje.

**Wzorzec rozumowania (przykład).** Przeciwnik: „Kara umowna należy się w pełnej wysokości, bo opóźnienie wyniosło 40 dni."
- FAKTYCZNY: czy 40 dni wynika z akt? (data odbioru k. 23 vs. twierdzenie) → riposta: rzeczywiste opóźnienie 12 dni.
- PRAWNY: art. 484 § 2 KC — miarkowanie kary rażąco wygórowanej → riposta: wniosek o miarkowanie.
- DOWODOWY: czy szkoda wykazana? (kara a brak szkody) → riposta: brak dowodu szkody osłabia żądanie pełnej kary.
- PROCEDURALNY: czy zarzut potrącenia zgłoszony w terminie (art. 2031 KPC)?
- KONSTYTUCYJNY: zwykle N/D (spór kontraktowy) — uzasadnij.
- STRATEGICZNY: cel przeciwnika = presja na ugodę, nie pełna kara → kontr-narracja: pokaż gotowość do procesu.

**Kontrprzykład (czego NIE robić).** Zbudować jedną mocną ripostę faktyczną i uznać sprawę za załatwioną. Jeśli sąd ustali fakt inaczej, niż zakładamy, a riposta prawna i proceduralna nie istnieją — linia pada w całości. **Redundancja płaszczyzn = odporność linii.**

---

## Powiązania

- Moduł: [`../../../stages/strategia/modules/danaco-mod-contra.md`](../../../stages/strategia/modules/danaco-mod-contra.md)
- Kontrakt wywołania: [`contract.md`](contract.md)
- Etap: [`../../../stages/strategia/SKILL.md`](../../../stages/strategia/SKILL.md) · Kontrakt etapu: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md) (sekcja 3, M1)
- Następny komponent: [`../danaco-armata/SKILL.md`](../danaco-armata/SKILL.md) (ranking zagrożeń → punkt nośny)
- Zasila prognozę: [`../danaco-prognoza/SKILL.md`](../danaco-prognoza/SKILL.md) (scenariusz pesymistyczny)
- Bramka: [`../../../orchestrator/gate-system.md`](../../../orchestrator/gate-system.md) (bramka 7)
- Learning: [`../../../stages/strategia/learning/macierz-6-wymiarow.md`](../../../stages/strategia/learning/macierz-6-wymiarow.md)
- Registry: [`../../registry.md`](../../registry.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
