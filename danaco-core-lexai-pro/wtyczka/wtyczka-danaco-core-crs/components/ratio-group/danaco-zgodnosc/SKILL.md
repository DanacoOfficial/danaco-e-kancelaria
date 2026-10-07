---
name: danaco-zgodnosc
user-invocable: false
description: >-
  Komponent M3 WARUNKOWY etapu ratio (subsumpcja): bada zgodność testowanej normy lub praktyki jej stosowania z wzorcami konstytucyjnymi (Konstytucja RP) i konwencyjnymi (EKPC) — przez test proporcjonalności z art. 31 ust. 3 oraz wykładnię prokonstytucyjną i proeuropejską — i wskazuje ścieżkę proceduralną zarzutu. Aktywny tylko gdy w sprawie występuje kwestia konstytucyjna; gdy nie, bramka 7 jest POMINIĘTA z jawną adnotacją (POMINIĘTA nie jest PASS). Zasila kotwice M4 i argumentację M5.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-zgodnosc

> Komponent **M3 [WARUNKOWY]** etapu `danaco-ratio`. Przeprowadza test zgodności podstawy
> normatywnej / praktyki jej stosowania z **Konstytucją RP** i **EKPC** — ale tylko gdy
> w sprawie *występuje* kwestia konstytucyjna. Jeśli nieaktywny → **bramka 7 POMINIĘTA**
> z **jawną adnotacją** (POMINIĘTA ≠ PASS — system nie symuluje wyniku, którego nie wykonał).

---

## Identyfikator kanonalny

`danaco-zgodnosc`

## Rola

Zbadać zgodność testowanej normy (lub praktyki jej stosowania) z wzorcami konstytucyjnymi
i konwencyjnymi — przez test proporcjonalności (art. 31 ust. 3 Konstytucji) i wykładnię
prokonstytucyjną/proeuropejską — oraz wskazać ścieżkę proceduralną podniesienia zarzutu.

## Etap i moduł

Etap: `danaco-ratio` · Moduł: `danaco-mod-zgodnosc` (**M3 z 6 — WARUNKOWY**). Po M2,
przed M4; dostarcza dodatkowy wzorzec/zarzut do kotwic (M4) i argumentacji (M5).

## Warunek aktywacji

**WARUNKOWY.** Aktywny, gdy w sprawie występuje kwestia konstytucyjna:
- ograniczenie praw lub wolności (test proporcjonalności),
- nierówność / dyskryminacja (art. 32 Konstytucji),
- naruszenie prawa do sądu / rzetelnego procesu (art. 45 Konstytucji; art. 6 EKPC),
- normę da się zaskarżyć do TK (pytanie prawne / skarga konstytucyjna),
- element prawa UE / EKPC.

```
              ┌──────────────────────────────────────────────────────┐
  warunek?    │ TAK → wykonaj test + zapisz vault.ratio.zgodnosc_konst │
              │ NIE → status_bramki_7: POMINIĘTA (jawna adnotacja)     │
              │       POMINIĘTA ≠ PASS — nie symuluj pozytywnego wyniku │
              └──────────────────────────────────────────────────────┘
```

- **delta:** aktywuje się, gdy zapalnik **otwiera** kwestię konstytucyjną nieobecną w biegu bazowym
  (→ `DODATKOWY` — nowy byt zgodności) albo gdy zmieniła się linia TK/ETPC (R9 → `KORYGUJ`).

## Wywołanie

Delegowany przez orchestratora / `danaco-agent-ratio` z kontraktem `kontrakt_etap`, po M2.
Pierwsza czynność: **ustalenie, czy warunek aktywacji spełniony** — jeśli NIE, komponent
kończy pracę adnotacją POMINIĘTA.

## Wejście / Wyjście

**Wejście (READ):**
```
vault.case.rezim + fakty  (warunek aktywacji)
vault.ratio.podstawy_prawne[]  (norma testowana — z M1)
vault.ratio.orzecznictwo[]     (linie TK/ETPC — z M2)
```

**Wyjście (WRITE → vault.ratio.zgodnosc_konst):**
```
{ aktywny: bool, status_bramki_7: OK | POMINIĘTA, wzorce[],
  test_proporcjonalnosci{ cel, koniecznosc, proporcjonalnosc_sensu_stricto },
  sciezka_proceduralna, ocena, ryzyko }
```

**Zależności:** wejście z M1/M2 + `vault.case`; wyjście zasila **M4** (wzorzec/zarzut
konstytucyjny do kotwic) i **M5** (argument prokonstytucyjny).

---

## Metodyka (learning)

### Wzorce kontroli (Konstytucja RP)

| Wzorzec | Treść |
|---|---|
| art. 2 | zasada państwa prawa: ochrona zaufania, uzasadnione oczekiwania |
| art. 31 ust. 3 | **podstawa testu proporcjonalności** — ograniczenia praw i wolności dopuszczalne tylko ustawą, gdy konieczne w demokratycznym państwie; test: cel / konieczność / proporcjonalność sensu stricto (koniunkcja — brak jednego ogniwa → NIEZGODNA) |
| art. 32 | równość wobec prawa, zakaz dyskryminacji |
| art. 45 | prawo do sądu (rzetelny, jawny proces, bez nieuzasadnionej zwłoki) |
| art. 64 | ochrona własności i innych praw majątkowych |
| art. 77 | prawo do wynagrodzenia szkody wyrządzonej przez władzę; droga sądowa |

### Test proporcjonalności (art. 31 ust. 3 Konstytucji) — koniunkcja trzech ogniw

```
1. CEL (przydatność):        czy ograniczenie służy realizacji uzasadnionego celu?
2. KONIECZNOŚĆ:              czy nie ma środka mniej dolegliwego osiągającego ten cel?
3. PROPORCJONALNOŚĆ          czy korzyść z ograniczenia przeważa nad ciężarem dla jednostki?
   SENSU STRICTO:
   Brak KTÓREGOKOLWIEK ogniwa → norma/praktyka NIEZGODNA z Konstytucją.
```

### Wymiar konwencyjny (EKPC) i wykładnia

- art. 6 EKPC (rzetelny proces — orzecznictwo ETPC: równość broni, rozsądny czas, jawność),
- art. 1 Protokołu nr 1 (ochrona własności),
- wykładnia prokonstytucyjna i proeuropejska — art. 91 Konstytucji (pierwszeństwo umowy
  ratyfikowanej / prawa UE przed ustawą).

### Ścieżka proceduralna (gdzie podnieść zarzut)

```
sąd powszechny/administracyjny → bezpośrednie stosowanie Konstytucji (art. 8 ust. 2)
TK                              → pytanie prawne (art. 193) lub skarga konstytucyjna (art. 79)
ETPC                            → po wyczerpaniu drogi krajowej
Komitet ONZ (np. MPPOiP)        → gdy właściwe
```

---

## Instrukcje krok-po-kroku

### Tryb bazowy

1. Ustal, czy warunek aktywacji spełniony. Jeśli **NIE** → `status_bramki_7: POMINIĘTA`,
   zapis adnotacji, KONIEC M3.
2. Dobierz wzorzec kontroli (art. 32/45/64/77/2 Konstytucji; art. 6 EKPC).
3. Przeprowadź test proporcjonalności (cel / konieczność / proporcjonalność sensu stricto).
4. Dobierz orzecznictwo TK/ETPC potwierdzające wzorzec (`danaco-tool-lex-szukaj`).
5. Wskaż ścieżkę proceduralną (sąd / TK / ETPC / Komitet ONZ).
6. Zapisz ocenę + ryzyko do `vault.ratio.zgodnosc_konst`; `gate-audyt(ktore=[7])`.

### Tryb delta

- Czy nowe okoliczności otwierają kwestię konstytucyjną nieobecną w biegu bazowym → `DODATKOWY`.
- Czy zmieniła się linia TK/ETPC (R9 aktualność) → `KORYGUJ`.

---

## Narzędzia

| Narzędzie | Wywołanie | Cel w komponencie |
|---|---|---|
| `danaco-tool-lex-szukaj` | TK/ETPC | orzecznictwo konstytucyjne/konwencyjne |
| `danaco-tool-lex-pakiet` | wzorce Konstytucji | komplet wzorców + komentarz |
| `danaco-tool-lex-wiernosc` | per cytat | bramka 8 — wierność cytatu wzorca/orzeczenia |
| `danaco-tool-gate-audyt` | `ktore=[7]` | bramka 7 (POMINIĘTA jeśli nieaktywny) |

---

## Bramki jakości

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| 7 — spójność grafu | spójność testu i wzorców z grafem sprawy | **POMINIĘTA** (jawna adnotacja) gdy moduł nieaktywny |

> POMINIĘTA **musi być zapisana** (`status_bramki_7: POMINIĘTA`) — nie pozostawiana pustą,
> nie symulowana jako PASS.

---

## Reguły specyficzne i reguły brzegowe

- POMINIĘTA jest **stanem jawnym** — zapisanym, audytowalnym; nie pustką i nie PASS.
- Test proporcjonalności jest **koniunkcją** trzech ogniw — brak jednego = niezgodność.
- M3 **nie zastępuje** subsumpcji (M4); dostarcza dodatkowy wzorzec/zarzut do kotwic i M5.
- Wykładnia prokonstytucyjna/proeuropejska ma **pierwszeństwo** przed podważaniem normy
  (najpierw szukaj znaczenia zgodnego z Konstytucją, dopiero potem kwestionuj normę).

## Pułapki (kontrprzykłady)

- ❌ „Moduł nieaktywny, więc bramkę 7 zaliczam PASS" → POMINIĘTA ≠ PASS; zapisz adnotację.
- ❌ Test proporcjonalności „2 z 3 ogniw spełnione, więc OK" → koniunkcja: brak jednego = niezgodność (`NIEZGODNA_KONSTYTUCJA` lub `NIEZGODNA_EKPC`).
- ❌ Od razu skarga do TK, gdy sąd może bezpośrednio zastosować Konstytucję (art. 8 ust. 2).
- ❌ Użycie kodu `PROPORCJONALNOSC_FAIL` bez ustalenia, czy podstawa wzorca to Konstytucja RP (→ `NIEZGODNA_KONSTYTUCJA`) czy EKPC (→ `NIEZGODNA_EKPC`) — brak rozróżnienia uniemożliwia wskazanie właściwej ścieżki proceduralnej.
- ❌ Pominięcie art. 31 ust. 3 Konstytucji jako podstawy testu proporcjonalności — art. 31 ust. 3 jest PODSTAWĄ WZORCA; wzorce kontroli z art. 32/45/64/77 wskazują PRZEDMIOT ochrony.

## Zakazy bezwzględne

- Pozostawienie bramki 7 pustej lub symulowanie PASS przy nieaktywnym module.
- Uznanie zgodności mimo niespełnienia choćby jednego ogniwa proporcjonalności (art. 31 ust. 3 Konstytucji — test koniunktywny).
- Użycie kodu ogólnego `PROPORCJONALNOSC_FAIL` bez kwalifikacji na `NIEZGODNA_KONSTYTUCJA` / `NIEZGODNA_EKPC` — wymóg rozróżnienia dla wskazania ścieżki proceduralnej.
- Cytat wzorca/orzeczenia TK/ETPC bez prowenancji (bramka 3) i wierności (bramka 8).

---

## Powiązania

- Kontrakt wywołania: [`contract.md`](contract.md)
- Moduł etapu: [`../../../stages/ratio/modules/danaco-mod-zgodnosc.md`](../../../stages/ratio/modules/danaco-mod-zgodnosc.md)
- Poprzedni komponent (M2): [`../danaco-orzecznictwo/SKILL.md`](../danaco-orzecznictwo/SKILL.md)
- Następny komponent (M4): [`../danaco-subsumpcja/SKILL.md`](../danaco-subsumpcja/SKILL.md)
- Skill etapu: [`../../../stages/ratio/SKILL.md`](../../../stages/ratio/SKILL.md)
- Learning: `../../../stages/ratio/learning/hierarchia-zrodel.md` · `../../../stages/ratio/learning/argumentacja-tworcza.md`
- Rejestr komponentów: [`../../registry.md`](../../registry.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
