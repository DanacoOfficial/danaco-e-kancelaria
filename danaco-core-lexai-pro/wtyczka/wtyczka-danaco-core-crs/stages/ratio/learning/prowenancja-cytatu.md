---
name: prowenancja-cytatu
description: >-
  Dokument edukacyjny obejmujący wszystkie moduły cytujące etapu ratio (M1/M2/M4/M5), wykładający
  regułę R3: żaden cytat normy, orzeczenia ani doktryny nie może pochodzić z pamięci modelu, lecz
  wyłącznie z wywołania bazy LEX, z zachowaniem wierności 1:1 (bramka 8) i dokładnym pinpointem.
  Rozróżnia bramkę 3 (pochodzenie, blokującą) od bramki 8 (dokładność), opisuje przepływ prowenancji
  przez moduły oraz zasady jej zachowania lub odnowienia przy przetwarzaniu delty sprawy.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ⑥ — Prowenancja cytatu (bramka 3: każdy cytat = wywołanie bazy)

> **Dokument edukacyjny** · Etap: ratio — wszystkie moduły cytujące (M1/M2/M4/M5).
> Uczy najważniejszej reguły wiarygodności: **żaden cytat normy ani orzeczenia nie
> powstaje z pamięci — każdy pochodzi z wywołania bazy LEX.**

---

## 1. Dlaczego prowenancja jest bramką BLOKUJĄCĄ (R3)

Cytat „z pamięci" to ryzyko **halucynacji** — przepisu, którego nie ma, albo tezy, której
sąd nie wydał. Na rozprawie jeden taki cytat niszczy wiarygodność całego pisma. Dlatego
bramka 3 jest **BLOKUJĄCA**: brak prowenancji = STOP eksportu (nie „retry", lecz blokada).

```
   ZASADA (R3 — PINPOINT-ADWERSARYJNY):
   każdy cytat (norma / orzeczenie / teza doktryny) MUSI:
      1. pochodzić z wywołania bazy LEX (lex_ref / prowenancja ref)
      2. być wierny 1:1 z brzmieniem źródła (bramka 8)
      3. mieć PINPOINT: dokładne miejsce (art./§/pkt; sygn./data/ustęp/teza)
   Brak choć jednego → bramka 3 FAIL → STOP eksportu.
```

---

## 2. Dwie bramki, dwie różne kontrole

| Bramka | Pyta | Narzędzie | Waga |
|---|---|---|---|
| **3 — prowenancja** | „Czy cytat *pochodzi* z bazy?" | `lex-prowenancja-orzeczenia` / `lex_ref` | BLOKUJĄCA |
| **8 — wierność** | „Czy cytat jest *dokładny* 1:1?" | `danaco-tool-lex-wiernosc` | Wysoka |

Prowenancja (3) to *pochodzenie* — czy w ogóle wywołano bazę. Wierność (8) to *dokładność*
— czy przytoczono dosłownie, bez przeinaczeń. Cytat może mieć prowenancję, ale być
niewierny (przeinaczona teza) — wtedy bramka 8 FAIL.

---

## 3. Pinpoint — co to znaczy „dokładne miejsce"

```
   NORMA:      akt + artykuł + jednostka redakcyjna  → np. „art. 471 KC"
               przy paragrafie/punkcie: „art. 379 pkt 5 KPC"
   ORZECZENIE: organ + sygnatura + data + ustęp/teza  → np.
               „uchwała SN z 17.02.2016, III CZP 108/15, teza 2"
   DOWÓD:      dokument:strona:punkt                   → „D-9:str.2:pkt.3"
```

Pinpoint umożliwia *adwersaryjną* weryfikację: przeciwnik (i sąd) może sprawdzić cytat
co do joty. Cytat bez pinpointu jest nieaudytowalny.

---

## 4. Przepływ prowenancji w ratio

```
   M1 norma     → lex-szukaj/lex-pakiet → lex_ref + pinpoint → bramka 3
   M2 orzecz.   → lex-szukaj → lex-prowenancja-orzeczenia → bramka 3
                → lex-wiernosc (1:1) → bramka 8
   M4 kotwica   → cytat normy/orzecz. w ogniwie NORMA/SKUTEK → bramka 3 + 8
   M5 argument  → oparcie (norma+autorytet) → bramka 3 + 8
```

Każdy moduł cytujący przechodzi przez tę samą bramkę. Spójność = jeden standard cytowania
w całym etapie.

---

## 5. Wzorzec vs. kontrprzykład

| Wzorzec (dobrze) | Kontrprzykład (źle) |
|---|---|
| „art. 471 KC" z `lex_ref` + cytat 1:1 | „chyba art. 471 KC, coś o szkodzie" (z pamięci) |
| „uchwała SN III CZP 108/15, teza 2" z prowenancją | „SN gdzieś orzekł, że…" bez sygnatury |
| teza przytoczona dosłownie | teza sparafrazowana i przeinaczona (bramka 8 FAIL) |

> **Zasada żelazna:** jeśli nie wywołano bazy — nie wolno cytować. Lepiej oznaczyć lukę
> niż wstawić cytat niepotwierdzony.

---

## 6. Prowenancja w delcie

W delcie reguła jest **niezmienna niezależnie od klasy** zapalnika: każdy *nowy* cytat
(w `KORYGUJ`/`UZUPEŁNIJ`/`DODATKOWY`) przechodzi bramkę 3. Cytaty z biegu bazowego, jeśli
norma/orzeczenie nie zmienione (R9), zachowują prowenancję; jeśli zmienione — wymagają
ponownego wywołania bazy.

---

## Powiązania

- Moduły: [`../modules/danaco-mod-orzecznictwo-ratio.md`](../modules/danaco-mod-orzecznictwo-ratio.md) · [`../modules/danaco-mod-podstawy.md`](../modules/danaco-mod-podstawy.md)
- Learning: [`linie-orzecznicze.md`](linie-orzecznicze.md) · [`metryki-temporalne.md`](metryki-temporalne.md)
- Kontrakt: [`../../../contracts/danaco-contract-ratio.md`](../../../contracts/danaco-contract-ratio.md) (bramka 3 BLOKUJĄCA · R3)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
