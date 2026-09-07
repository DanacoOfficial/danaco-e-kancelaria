---
name: danaco-zarzuty
user-invocable: false
description: >-
  Warunkowy komponent warstwy redakcyjnej (moduł M3 z 6) etapu redakcji w pipeline Danaco Core CRS, aktywny wyłącznie gdy pismo jest środkiem zaskarżenia (apelacja, zażalenie, skarga kasacyjna, skarga do WSA/NSA). Konstruuje zarzuty w formacie 3-elementowym (norma naruszona, sposób naruszenia, verbatim cytat z pinpointem — reguła R3) plus test wpływu na wynik i układa je w obligatoryjnej hierarchii w zależności od reżimu (P6). Bramka 5; gdy nieaktywny — POMINIĘTA z adnotacją. Zasila sekcję E w M5.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-zarzuty [WARUNKOWY]

> Etap: [`danaco-redakcja`](../../../stages/redakcja/SKILL.md) · Moduł: [`danaco-mod-zarzuty` (M3)](../../../stages/redakcja/modules/danaco-mod-zarzuty.md) · Kontrakt wywołania: [`contract.md`](./contract.md)
> Macierz **reżim × podstawa zaskarżenia (P6)** · **R3 PINPOINT-ADWERSARYJNY** · bramka **5**.

---

## Identyfikator kanonalny

`danaco-zarzuty`

Alias kanonu: `skill`. Komponent **WARUNKOWY** warstwy redakcyjnej — aktywny wyłącznie, gdy pismo
jest środkiem zaskarżenia.

---

## Rola

`danaco-zarzuty` konstruuje **zarzuty zaskarżeniowe w formacie 3-elementowym** z **cytatem z
zaskarżonego orzeczenia** (R3) i układa je w **obligatoryjnej hierarchii per reżim** według macierzy
reżim × podstawa (P6).

### Rozwinięcie roli i celu (metodyka)

Zarzut zaskarżeniowy twierdzi jedno: **sąd się pomylił**. To twierdzenie jest jednak puste, dopóki
nie zostanie podparte **dowodem pomyłki — verbatim cytatem z uzasadnienia**. Bez pinpointu strona
przeciwna obali zarzut jednym zdaniem: „tego sąd nie stwierdził" albo „cytat wyrwany z kontekstu". To
jest sedno reguły **R3 PINPOINT-ADWERSARYJNY**: każdy zarzut musi wskazywać **dokładne miejsce** w
zaskarżonym orzeczeniu (strona/akapit) i przytaczać je **dosłownie**. Zarzut bez pinpointu jest
**procesowo bezbronny**.

Drugim filarem komponentu jest **hierarchia**. Środki zaskarżenia mają wewnętrzną logikę pierwszeństwa:
nieważność postępowania i bezwzględne przyczyny odwoławcze sąd bada **z urzędu** i mają skutek
najdalej idący — dlatego muszą iść pierwsze. `danaco-zarzuty` nie tylko buduje zarzuty, lecz
**porządkuje** je tak, by pismo prowadziło sąd od najsilniejszej podstawy do najsłabszej.

> **Dlaczego to osobny komponent warunkowy.** Brak zarzutów jest **stanem naturalnym** dla pism
> niezaskarżeniowych (pozew, wniosek, odpowiedź). Dlatego komponent jest WARUNKOWY, a jego bramka 5
> — gdy nieaktywny — jest **POMINIĘTA z jawną adnotacją**, nie FAIL. POMINIĘTA nigdy nie symuluje
> PASS.

---

## Etap i moduł

Etap: `danaco-redakcja` | Moduł: `danaco-mod-zarzuty` (**M3 z 6**) | Bramka modułowa: **5**
(KRYTYCZNA/Wysoka).

Komponent zasila M5 (`danaco-studio`) gotowymi, uhierarchizowanymi zarzutami, które wchodzą do
sekcji E (uzasadnienie) pisma zaskarżeniowego.

---

## Warunek aktywacji

```
WARUNKOWY: pismo = ŚRODEK ZASKARŻENIA
           (apelacja / zażalenie / skarga kasacyjna / skarga do WSA lub NSA)
JEŚLI NIEAKTYWNY → moduł POMINIĘTY,
                   bramka 5 POMINIĘTA z jawną adnotacją (NIE symuluje PASS)
```

| Ścieżka | Aktywacja |
|---|---|
| **BIEG BAZOWY** | AKTYWNY, jeśli `vault.redakcja.brief.rodzaj_pisma ∈ {apelacja, zażalenie, skarga kasacyjna, skarga WSA/NSA}` |
| **DELTA** | AKTYWNY, jeśli zapalnik = WYROK NIEKORZYSTNY (klasa C) i pismo delta jest środkiem zaskarżenia; w przeciwnym razie POMINIĘTY |

---

## Wywołanie

```
# Sekwencja bazowa (M3 — zarzuty):
1. danaco-tool-lex-szukaj(READ)     → podstawy zaskarżenia per reżim (368/438/174/145)
2. danaco-tool-lex-pakiet(READ)     → pakiet zaskarżeniowy (orzecznictwo per podstawa)
3. ZBUDUJ zarzuty: ① norma + ② sposób + ③ cytat z zaskarżonego (verbatim + pinpoint) + wpływ
4. UŁÓŻ w hierarchii per reżim (nieważność / bezwzględne PIERWSZE)
5. danaco-tool-lex-wiernosc(READ)   → cytat normy 1:1 + cytat zaskarżonego (pinpoint zgodny)
6. danaco-tool-gate-audyt(bramka 5) → format 3-elem. + cytat + pinpoint + hierarchia + wpływ
```

```
# Sekwencja delta (delta-M3):
- zapalnik = WYROK NIEKORZYSTNY (klasa C) → AKTYWNY: pełny zestaw zarzutów per zaskarżone orzeczenie
- pismo delta nie jest środkiem zaskarżenia → POMINIĘTY (adnotacja, nie PASS)
```

---

## Wejście / Wyjście

### Wejście

| Źródło | Zawartość |
|---|---|
| zaskarżone orzeczenie (treść uzasadnienia z `vault.akta` lub akt) | materiał do cytatu R3 + pinpointu |
| `vault.case.reżim_procesowy` | wybór gałęzi macierzy (KPC/KPK/PPSA) |
| `vault.ratio` | norma naruszona (człon ① zarzutu) |

### Wyjście

```
vault.redakcja.zarzuty = {
  aktywny: true,
  rezim: "KPC | KPK | PPSA",
  zarzuty: [{ norma_naruszona, sposob,
              cytat_zaskarzonego: { verbatim, str, akapit }, wplyw }],
  hierarchia_zachowana: true
}
```

### Zależności

- **Wejściowe:** zaskarżone orzeczenie, `vault.case.reżim_procesowy`, `vault.ratio`.
- **Wyjściowe:** M5 `danaco-studio` (sekcja E pisma), bramka 5.
- **Narzędzia:** `danaco-tool-lex-szukaj`, `danaco-tool-lex-pakiet`, `danaco-tool-lex-wiernosc`,
  `danaco-tool-gate-audyt`.

---

## Macierz reżim × podstawa zaskarżenia (P6)

```
REŻIM CYWILNY (KPC):
    art. 368 § 1 KPC — wymogi apelacji + art. 369 KPC (termin 2 tyg. od doręczenia uzasadnienia)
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

---

## Format 3-elementowy zarzutu + cytat z zaskarżonego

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

+ WPŁYW NA WYNIK:
    "Naruszenie miało istotny/bezpośredni wpływ na wynik sprawy, albowiem
     [gdyby nie naruszenie, wynik byłby X]"
```

---

## Hierarchia zarzutów (obligatoryjna kolejność w piśmie)

| Reżim | Kolejność |
|---|---|
| KPC | nieważność (art. 379) → prawo materialne → prawo procesowe → fakty |
| KPK | art. 439 (bezwzględne) → 438 pkt 1 → pkt 2 → pkt 3 → pkt 4 |
| PPSA | art. 174 pkt 1 (prawo materialne) → pkt 2 (procedura z testem wpływu) |

> **Dlaczego ta kolejność.** Nieważność i bezwzględne przyczyny odwoławcze sąd bada **z urzędu** i
> mają skutek najdalej idący (uchylenie niezależnie od reszty) — dlatego idą pierwsze. Prawo
> materialne przed procesowym, bo gdy fakty ustalono trafnie, błąd materialny prowadzi wprost do
> zmiany wyroku, a procesowy wymaga jeszcze testu wpływu. Fakty na końcu, bo są najtrudniejsze do
> podważenia (swobodna ocena dowodów — art. 233 KPC).

---

## Metodyka (learning) — jak myśleć jak autor środka zaskarżenia

### Wzorzec rozumowania (od pomyłki sądu do zarzutu)

```
obserwacja:  sąd zastosował art. 471 KC, choć stan faktyczny był deliktem (art. 415 KC)
             ↓
①  "Sąd naruszył art. 415 KC w zw. z art. 471 KC..."
②  "...przez błędne zastosowanie reżimu kontraktowego do stanu deliktowego."
③  "Sąd stwierdził: «strony łączył stosunek zobowiązaniowy» — uzasadnienie str. 7, akapit 3,
     podczas gdy z ustaleń wynika brak umowy między stronami."
+  "Naruszenie miało bezpośredni wpływ na wynik, albowiem reżim deliktowy prowadzi do innej
     podstawy i innego rozkładu ciężaru dowodu."
HIERARCHIA: zarzut materialny → przed ewentualnym procesowym.
```

### Kontrprzykład (czego NIE robić)

> „Sąd źle ocenił sprawę i niesłusznie zastosował zły przepis." — **zarzut gołosłowny:** brak
> wskazania konkretnego przepisu (①), brak nazwania sposobu naruszenia (②), brak verbatim cytatu z
> pinpointem (③), brak testu wpływu. Werdykt: `ZARZUT_BEZ_PINPOINTU` → bramka 5 FAIL.

### Pułapki

- **Zarzut procesowy bez testu wpływu** = niekompletny; sąd uzna go za bezskuteczny.
- **Cytat sparafrazowany** — „sąd uznał, że strony coś łączyło" zamiast verbatim — pozwala stronie
  przeciwnej zarzucić wyrwanie z kontekstu.
- **Zła kolejność** — postawienie zarzutu faktycznego przed nieważnością osłabia konstrukcję pisma
  (sąd najpierw bada z urzędu to, co najdalej idące).

---

## Zasady specyficzne

1. **Zarzut bez cytatu i pinpointu = ZARZUT_BEZ_PINPOINTU = bramka 5 FAIL** (R3).
2. **POMINIĘTA × bramka KRYTYCZNA:** bramka 5 jest KRYTYCZNA/Wysoka, lecz gdy pismo NIE jest środkiem
   zaskarżenia — POMINIĘTA jest **legalna** (nie flaga), bo brak zarzutów to stan naturalny. Adnotacja
   obowiązkowa, PASS niesymulowany.
3. **Termin zaskarżenia** (art. 369 KPC i odpowiedniki) weryfikuje bramka 1 (M6/finał) — **nie tu**.
4. **Hierarchia obligatoryjna** — nieważność/bezwzględne ZAWSZE pierwsze; naruszenie kolejności =
   niekompletność konstrukcji.
5. **Wybór gałęzi macierzy** sterowany `vault.case.reżim_procesowy` — zarzut KPC nie może mieć
   podstawy z PPSA.

---

## Powiązania

- Moduł: [`../../../stages/redakcja/modules/danaco-mod-zarzuty.md`](../../../stages/redakcja/modules/danaco-mod-zarzuty.md)
- Etap: [`../../../stages/redakcja/SKILL.md`](../../../stages/redakcja/SKILL.md)
- Kontrakt etapu: [`../../../contracts/danaco-contract-redakcja.md`](../../../contracts/danaco-contract-redakcja.md) (M3)
- Komponent scalający: [`../danaco-studio/SKILL.md`](../danaco-studio/SKILL.md) (sekcja E)
- Kontrakt wywołania: [`contract.md`](./contract.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
