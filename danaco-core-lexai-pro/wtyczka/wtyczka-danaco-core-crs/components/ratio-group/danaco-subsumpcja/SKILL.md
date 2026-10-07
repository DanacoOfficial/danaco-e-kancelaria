---
name: danaco-subsumpcja
user-invocable: false
description: >-
  Komponent M4 KEYSTONE etapu ratio (subsumpcja) — zwornik warstwy prawnej. Podciąga stan
  faktyczny pod normę dla każdej tezy w postaci kotwic 5-elementowych (norma, próg, fakt,
  dowód, skutek), z wariantami A/B/C i kontrargumentami przeciwnika, wyznacza ogniwo
  najsłabsze jako wejście do formuły siły linii (P8). Egzekwuje kontrolę R1 wg kotwicy
  (twarda), pod bramkami DanacoGate 2 (pokrycie), 7 (spójność grafu) i 8 (wierność);
  zasila kandydaci_linia i strategię.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-subsumpcja

> Komponent **M4 [KEYSTONE]** etapu `danaco-ratio` — **zwornik** całej warstwy prawnej.
> Podciąga ustalony stan faktyczny pod normę **per każdą tezę** w postaci **KOTWICY
> 5-ELEMENTOWEJ** (norma / próg / fakt / dowód / skutek), z wariantami A/B/C
> i kontrargumentami. **Zmiana nazwy v1.4:** dawniej `danaco-ratio` → `danaco-subsumpcja`
> (kolizja nazwy z etapem `danaco-ratio`). Błąd tutaj propaguje się na całą warstwę.

---

## Identyfikator kanonalny

`danaco-subsumpcja` *(dawniej `danaco-ratio` — zmiana nazwy v1.4)*

## Rola

Zbudować **kotwice 5-elementowe** per teza prawna (norma/próg/fakt/dowód/skutek),
z wariantami strategicznymi A/B/C i kontrargumentami przeciwnika, oraz wyznaczyć
`ogniwo_najslabsze` każdej kotwicy (wejście do formuły siły linii S, P8 — strategia).

## Etap i moduł

Etap: `danaco-ratio` · Moduł: `danaco-mod-subsumpcja` (**M4 z 6 — KEYSTONE**). Po M1–M3;
zasila syntezę `kandydaci_linia` i całą strategię.

## Warunek aktywacji

- **bieg bazowy:** **ZAWSZE** (po M1–M3; wymaga norm z M1, orzecznictwa z M2, ew. wzorca z M3).
- **delta:** **ZAWSZE** — weryfikacja aktualności kotwic wobec nowego materiału; ponowny
  R1 per kotwicę; tryby specjalne: **sąd jako adwersarz** i **stagnacja** (niżej).

## Wywołanie

Delegowany przez orchestratora / `danaco-agent-ratio` z kontraktem `kontrakt_etap`,
po M3. To moduł zwornikowy — orchestrator nadaje mu najwyższy priorytet jakości.

## Wejście / Wyjście

**Wejście (READ):**
```
M1: vault.ratio.podstawy_prawne[]   (normy + temporalnosc)
M2: vault.ratio.orzecznictwo[]      (most, ranking R7)
M3: vault.ratio.zgodnosc_konst      (wzorzec/zarzut — jeśli aktywny)
vault.akta: W2 (fakty + mapa dowodowa — pinpointy)
vault.case: zdarzenie.data (R1 per kotwicę)
```

**Wyjście (WRITE → vault.ratio.subsumpcja[]):**
```
per teza: {
  kotwice_5el[]:   { norma, prog, fakt, dowod, skutek, ogniwo_najslabsze, lex_ref },
  warianty_ABC[]:  { A: ostrożny, B: zrównoważony, C: ofensywny },
  kontrargumenty[]:{ teza_przeciwnika, riposta }   # ≥3 per kotwicę wiodącą
}
→ zasila kandydaci_linia (formuła S, P8)
```

**Zależności:** wejście z M1/M2/M3 + akta + case; wyjście = KEYSTONE → strategia.

---

## Metodyka (learning)

### Kotwica = minimum logiczne pełnego rozumowania prawniczego

Brak jednego elementu tworzy lukę, którą strona przeciwna lub sąd wypełnią na swoją korzyść.

```
                    KOTWICA 5-ELEMENTOWA
   ┌─────────┬────────────────────────────────────────────────────────┐
   │ NORMA   │ przepis (art./§/pkt — pełna podstawa)                    │
   │         │ R1 SENTINEL-TEMPORALNY per kotwicę:                       │
   │         │   WARUNEK PRZEJŚCIA: norma.data_wejscia ≤ zdarzenie.data  │
   │         │   IF norma.data_wejscia > zdarzenie.data → TEMPORALNY FAIL│
   │         │   → kotwica NIE wchodzi do linii wiodącej                 │
   │ PRÓG    │ przesłanki hipotezy normy (komplet warunków zastosowania) │
   │ FAKT    │ konkretne fakty wypełniające próg (pinpoint z W2 akta)    │
   │ DOWÓD   │ środek dowodowy potwierdzający fakt (pinpoint mapy dow.)  │
   │ SKUTEK  │ dyspozycja normy → żądanie / zarzut / skutek prawny       │
   └─────────┴────────────────────────────────────────────────────────┘
       Brak któregokolwiek elementu → kotwica NIEKOMPLETNA → bramka 2 FAIL
       Siła kotwicy = siła NAJSŁABSZEGO ogniwa (model min → formuła S, P8)
```

**Dlaczego DOWÓD jest osobnym ogniwem.** Bez wskazania środka dowodowego teza jest
gołosłowna — art. 6 KC (ciężar dowodu) obciąża tego, kto z faktu wywodzi skutki prawne.
Kotwica z mocną normą, ale bez dowodu faktu, jest słaba i musi być tak oceniona.

### Przykład kotwicy (art. 471 KC — odpowiedzialność kontraktowa)

```
NORMA:   art. 471 KC „Dłużnik obowiązany jest do naprawienia szkody…"
         (data wejścia: 1.01.1965; zdarzenie: 2024 → R1 OK)
PRÓG:    (a) istnienie zobowiązania; (b) niewykonanie/nienależyte wykonanie;
         (c) szkoda; (d) związek przyczynowy adekwatny (art. 361 § 1 KC)
FAKT:    (a) umowa z 15.01.2024 (D-1); (b) brak dostawy do 20.02.2024 (D-5);
         (c) utrata kontraktu z X = 47 800 zł (D-9); (d) chronologia D-5 → D-9
DOWÓD:   D-1:str.3:pkt.4 (termin); D-5:str.1 (WZ); D-9:str.2 (nota obciążeniowa)
SKUTEK:  zasądzenie 47 800 zł + odsetki ustawowe za opóźnienie od 21.02.2024
ogniwo_najslabsze: (d) związek przyczynowy — wymaga wzmocnienia w M5
```

### Progi (P2 — bramka 2 KRYTYCZNA)

```
≥ 3 kotwice 5-elementowe per teza wiodąca (poniżej = pokrycie subsumpcyjne niewystarcz.)
per kotwica: ≥ 1 pinpoint dowodowy z W2 mapy dowodowej (brak = FAIL dowodowy)
```

### Warianty A/B/C — świadoma decyzja strategiczna, nie ozdoba

| Wariant | Charakter | Ryzyko | Pułap |
|---|---|---|---|
| A — ostrożny | najsilniejsze przesłanki, najwęższy zakres | niskie | niższy |
| B — zrównoważony | kompromis pewność/ambicja roszczenia | średnie | średni |
| C — ofensywny | korzystniejsza interpretacja | wyższe | wyższy |

### Kontrargumenty

Per kotwica wiodąca: **≥3 kontrargumenty** przeciwnika („co powie strona") + riposty —
wejście dla strategii (kontrargumentacja, macierz 6 wymiarów, P6; salwa armaty R10).

---

## Tryby specjalne delty

### Sąd jako adwersarz (zapalnik = niekorzystne rozstrzygnięcie sądu)

Kotwica **per zarzut zaskarżenia** — sąd traktowany jak strona przeciwna:
```
NORMA:  przepis o uchybieniu sądu (np. nieważność — art. 379 KPC)
PRÓG:   przesłanki uchybienia
FAKT:   zachowanie/zaniechanie sądu
DOWÓD:  protokół / uzasadnienie
SKUTEK: uchylenie / zmiana / stwierdzenie nieważności
+ ranking uchybień wg wagi i szansy skuteczności
```

### Stagnacja (klasa E)

Kotwica skargi na przewlekłość: ustawa z 17.06.2004 (art. 2 § 1, art. 4) / KPA art. 37
(ponaglenie) / PPSA art. 52 (wyczerpanie środków zaskarżenia) i art. 149 (uwzględnienie
skargi na bezczynność organów).

### WYCOFANIE (R5 — 5. tryb delta)

Brak utrzymywalnej kotwicy (warunki kumulatywne niespełnione) → kwalifikacja **WYCOFANIE**
(R5). To uczciwa, dopuszczalna konkluzja delty — nie porażka, lecz ochrona przed pismem
bez podstawy.

---

## Instrukcje krok-po-kroku

### Tryb bazowy

1. Per teza prawna → zbuduj **≥3 kotwice 5-elementowe** (komplet 5 ogniw).
2. Per kotwica → **R1 sentinel-temporalny** (powtórzony per kotwicę); TEMPORALNY FAIL →
   kotwica nie wchodzi do linii wiodącej.
3. Per kotwica → pinpoint faktu (W2) i dowodu (mapa dowodowa); **≥1 pinpoint dowodowy**.
4. Per kotwica → oceń wagę każdego ogniwa, wyznacz `ogniwo_najslabsze` (→ formuła S, P8).
5. Per teza → warianty A/B/C (różne ścieżki prawne, różne ryzyko).
6. Per kotwica wiodąca → **≥3 kontrargumenty + riposty**.
7. `danaco-tool-sprawa-podgraf` → osadź węzły kotwic w grafie sprawy.
8. Cytaty normy/orzeczenia → `danaco-tool-lex-wiernosc` (bramki 3, 8);
   `gate-audyt(ktore=[0,2,7,8])`.

### Tryb delta

- Czy kotwice są aktualne wobec nowego materiału (fakty/dowody z akta-delta)?
- Ponowny R1 per kotwicę (norma znowelizowana/uchylona → przelicz).
- Zapalnik = sąd jako adwersarz / stagnacja → kotwice per zarzut (wyżej).
- Brak utrzymywalnej kotwicy → **WYCOFANIE (R5)**.

---

## Narzędzia

| Narzędzie | Wywołanie | Cel w komponencie |
|---|---|---|
| `danaco-tool-lex-szukaj` | per teza | normy/przesłanki dla kotwic |
| `danaco-tool-lex-wiernosc` | per cytat | bramki 3, 8 |
| `danaco-tool-sprawa-podgraf` | węzły kotwic | osadzenie w grafie sprawy |
| `danaco-tool-gate-audyt` | `ktore=[2,7,8]` | bramki DanacoGate 2, 7, 8 |

---

## Kontrole komponentu (bramki DanacoGate + kontrola wewnętrzna)

> **R1** (poniżej) to kontrola wewnętrzna komponentu, NIE bramka DanacoGate 0 — bramka 0
> („Zgodność reżimowa") kanonicznie należy do `danaco-wszczecie`/`danaco-forum` (patrz
> `_bramki.yaml`). Zbieżność cyfr przypadkowa; `gate-audyt` wywołujemy z `ktore=[2,7,8]`.
> Bramki 2, 7, 8 są tu kanoniczne i realnie zasilane (subsumpcja jest ich właścicielem).

| Kontrola | Warunek | Waga | Gdy FAIL |
|---|---|---|---|
| **R1 — temporalna** | R1 per kotwicę OK | **TWARDA** | kotwica nie wchodzi do linii (STOP kotwicy) |
| Bramka 2 — progi (P2) | ≥3 kotwice/teza; ≥1 pinpoint dowodowy/kotwicę | **KRYTYCZNA** | Retry |
| Bramka 7 — spójność | spójność kotwic w grafie sprawy | Wysoka | Retry |
| Bramka 8 — wierność | cytaty norm/orzeczeń 1:1 | Wysoka | Retry |

> KEYSTONE: po **3× FAIL** → **takeover chirurgiczny (R2)** → STAN 2. Błąd temporalny
> w normie kotwicy = **KEYSTONE FAIL** propagujący się na całą warstwę.

---

## Reguły specyficzne i reguły brzegowe

- **R1 MUSI** być wykonany w M1 *i* powtórzony per kotwicę tutaj — błąd temporalny = KEYSTONE FAIL.
- Kotwica **niekompletna** (brak ogniwa) ≠ kotwica **słaba** — niekompletna jest blokadą bramki 2.
- `ogniwo_najslabsze` to dane wejściowe do formuły S w strategii (P8) — **nie pomijać**.
- Warianty A/B/C to decyzja strategiczna, nie ozdoba — każdy z inną oceną ryzyka.
- WYCOFANIE (R5) jest dopuszczalną konkluzją delty, gdy brak utrzymywalnej kotwicy.

## Pułapki (kontrprzykłady)

- ❌ Kotwica „norma + fakt + skutek" bez PROGU i DOWODU → niekompletna (bramka 2 FAIL).
- ❌ „Norma mocna, więc kotwica mocna" mimo braku dowodu faktu → siła = najsłabsze ogniwo (P8).
- ❌ Pominięcie `ogniwo_najslabsze` → strategia nie policzy S (P8) → linia bez oceny siły.
- ❌ R1 tylko w M1, bez powtórzenia per kotwicę → ryzyko przeoczenia nowelizacji punktowej.
- ❌ Kotwica wiodąca bez ≥3 kontrargumentów + riposta → bramka 2 FAIL (`KOTWICA_WIODACA_BEZ_KONTRARGUMENTOW`).
- ❌ Obliczanie siły linii jako średniej arytmetycznej ogniw → ukrywa najsłabszy punkt; wymagany model min: S = 0.4·min(ogniwa) + 0.6·geom-EV (P8, referencja `subsumpcja-i-argumentacja.md` §2).

## Zakazy bezwzględne

- Kotwica bez kompletu 5 ogniw (bramka 2).
- Norma kotwicy poza chwilą zdarzenia (R1 — kontrola twarda).
- Kotwica wiodąca bez ≥3 kontrargumentów + ripost.
- Zakończenie bez zapisu `subsumpcja[]` z `ogniwo_najslabsze` (potrzebne strategii — P8).

---

## Powiązania

- Kontrakt wywołania: [`contract.md`](contract.md)
- Moduł etapu: [`../../../stages/ratio/modules/danaco-mod-subsumpcja.md`](../../../stages/ratio/modules/danaco-mod-subsumpcja.md)
- Poprzedni komponent (M3): [`../danaco-zgodnosc/SKILL.md`](../danaco-zgodnosc/SKILL.md)
- Następny komponent (M5): [`../danaco-flow/SKILL.md`](../danaco-flow/SKILL.md)
- Skill etapu: [`../../../stages/ratio/SKILL.md`](../../../stages/ratio/SKILL.md)
- Konsument: `../../strategia-group/` (formuła S, P8 — `ogniwo_najslabsze`)
- Delta: `../../../stages/delta/twardy-warunek-akt.md` · `../../../stages/delta/sad-jako-adwersarz.md`
- Learning: `../../../stages/ratio/learning/kotwica-5-elementowa.md` · `../../../stages/ratio/learning/metryki-temporalne.md`
- Rejestr komponentów: [`../../registry.md`](../../registry.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
