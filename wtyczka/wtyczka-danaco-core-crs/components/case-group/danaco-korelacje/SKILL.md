---
name: danaco-korelacje
user-invocable: false
description: >
  Komponent etapu case (M4): wydaje osąd procesowy o powiązaniach — które wzmacniają, a które osłabiają linię wiodącą i z jakim skutkiem. Bada obligatoryjnie blokady formalne (res iudicata art. 366, litispendencja, związanie art. 386 § 6 KPC), a warunkowo — gdy portfolio-indeks dostępny — wzorce cross-portfolio jako sygnał systemowy dla silnika obalania wiarygodności (P1). Strzeże bramki 7; część cross-portfolio bywa POMINIĘTA bez indeksu (TBD-02). Komponent nowy, działa w trybie warunkowym.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-korelacje

`[🆕 NOWY · ⚠ TBD-02: portfolio-indeks wymagany przed pełnym uruchomieniem części cross-portfolio]`

## Identyfikator kanonalny

```
danaco-korelacje
```

Alias: `skill` · Etap macierzysty: `danaco-case` · Moduł: `danaco-mod-korelacje`
Kontrakt wywołania: [`contract.md`](contract.md) · Znacznik decyzji: [`TBD.md`](TBD.md)

---

## Rola

Komponent **oceny powiązań [P3]**: NIE inwentaryzuje, lecz wydaje **osąd procesowy** —
które powiązania wzmacniają, a które osłabiają linię wiodącą i z jakim skutkiem. Bada
obligatoryjnie blokady formalne (res iudicata, litispendencja, związanie art. 386 § 6 KPC),
a warunkowo (gdy portfolio-indeks dostępny) wzorce cross-portfolio jako sygnał systemowy
do silnika obalania wiarygodności (P1). Strzeże **bramki 7** (POMINIĘTA dla części
cross-portfolio, jeśli brak indeksu).

---

## Etap i moduł

Etap: `danaco-case` | Moduł: `danaco-mod-korelacje` (M4 z M4, ostatni moduł case)

Komponent jest mostem case→strategia/ratio w wymiarze relacyjnym: blokady formalne
decydują, czy w ogóle warto budować linię (pismo w sprawie objętej res iudicata jest
bezużyteczne), a sygnał systemowy z cross-portfolio zasila hipotezę obalającą wiarygodność
przeciwnika (P1, `danaco-tool-korelacje`).

---

## Warunek aktywacji

| Wywołanie | Zakres formalny (res iudicata / litispendencja / 386 §6) | Zakres cross-portfolio |
|---|---|---|
| **BAZOWE** (nowa sprawa) | ZAWSZE (obligatoryjny — niezależny od indeksu) | WARUNKOWY (tylko gdy portfolio-indeks dostępny) |
| **DELTA** | ZAWSZE — czy zapalnik tworzy nowe powiązanie/blokadę | WARUNKOWY (gdy indeks dostępny) |

Część cross-portfolio bez indeksu = **POMINIĘTA** (jawna adnotacja na bramce 7; NIE
symuluje PASS, NIE blokuje pipeline).

---

## Wywołanie

```
BIEG BAZOWY:
  danaco-agent-case → [danaco-korelacje / M4]
    1. READ vault.case.strony (M1) + vault.case.rezim_procesowy (M2)
    2. RES IUDICATA (art. 366) — test trójelementowy (strony ∧ żądanie ∧ podstawa)
    3. LITISPENDENCJA (art. 192 pkt 1) — czy toczy się postępowanie o to samo
    4. ART. 386 §6 — związanie oceną prawną sądu II instancji
    5. historia instancyjna → które ogniwa rozstrzygnięte (→ ratio)
    6. IF portfolio-indeks: danaco-tool-korelacje → OCENA wzmacnia/osłabia + sygnał P1
       ELSE: część cross-portfolio POMINIĘTA (adnotacja)
    7. danaco-tool-gate-audyt → BRAMKA 7

DELTA:
  danaco-agent-case → [danaco-korelacje / M4 weryfikacja]
    1. czy zapalnik tworzy litispendencję (równoległa sprawa)? → KORYGUJ/DODATKOWY
    2. czy nowe rozstrzygnięcie uruchamia art. 386 §6? → KORYGUJ
```

---

## Wejście / Wyjście

### Wejście
```
vault.case.strony            (z M1 — identyczność stron dla testu res iudicata) (obowiązkowe)
vault.case.rezim_procesowy   (z M2 — przedmiot/podstawa dla testu trójelement.)  (obowiązkowe)
portfolio-indeks             (zewnętrzny — ⚠ TBD-02, OPCJONALNY, przez HUB)
vault.case.powiazania        (delta — READ)
```

### Wyjście
```
vault.case.powiazania {
  res_iudicata    : {ocena: BLOKUJE|NIE_BLOKUJE|OBEJSCIE,
                     test:{strony,zadanie,podstawa}, uzasadnienie}
  litispendencja  : {ocena: TAK|NIE, sygn_sprawy}
  art_386_6       : {ocena, zakres_zwiazania}
  historia_inst[] : [{instancja, rozstrzygniecie, ogniwa_rozstrzygniete}]
  cross_portfolio : {status: AKTYWNE|POMINIĘTA,
                     wzmacniaja[], oslabiaja[], sygnal_systemowy}
}
```

### Zależności
| Kierunek | Element | Relacja |
|---|---|---|
| Konsumuje | `vault.case.strony` (M1), `vault.case.rezim_procesowy` (M2) | test trójelementowy |
| Konsumuje (opcj.) | portfolio-indeks (HUB) | cross-portfolio [⚠ TBD-02] |
| Produkuje dla | etap `ratio` | ogniwa rozstrzygnięte → kontekst kotwic 5-elementowych |
| Produkuje dla | silnik P1 (`danaco-tool-korelacje`) | sygnał systemowy wzorca sprzeczności |
| Narzędzia | `danaco-tool-lex-szukaj`, `danaco-tool-sprawa-podgraf`, `danaco-tool-korelacje`, `danaco-tool-gate-audyt` | READ/WRITE + bramka 7 |

---

## Zasady specyficzne

1. **P3 — OCENA, nie inwentaryzacja.** Zakazane jest wypisanie listy spraw bez osądu.
   Wymagane: „ta korelacja WZMACNIA linię, bo…", „ta OSŁABIA, ryzyko w EV…". Lista bez
   skutku = FAIL metodyki P3.

2. **Blokady formalne = kategoria nadrzędna.** Res iudicata (art. 366) i litispendencja
   (art. 192 pkt 1) badane OBLIGATORYJNIE, niezależnie od dostępności indeksu. Pismo
   najwyższej jakości w sprawie objętej powagą rzeczy osądzonej jest bezużyteczne — sąd je
   odrzuci (art. 199 § 1 pkt 2 dla litispendencji).

3. **Test trójelementowy res iudicata = KONIUNKCJA.** Identyczne STRONY ∧ identyczne
   ŻĄDANIE ∧ identyczna PODSTAWA. Brak choćby jednego elementu → NIE_BLOKUJE. Pełna
   tożsamość → BLOKUJE → STOP konsultacyjny do decyzji prowadzącego.

4. **Cross-portfolio WARUNKOWY — POMINIĘTA bez indeksu.** Jeśli portfolio-indeks
   niedostępny: część cross-portfolio = POMINIĘTA z jawną adnotacją (bramka 7). NIGDY nie
   symuluje PASS. Szczegóły decyzji: [`TBD.md`](TBD.md).

5. **Sygnał systemowy do P1.** Gdy indeks dostępny, komponent szuka wzorca sprzeczności w
   narracji przeciwnika powtarzającego się w innych sprawach podmiotu — to zasila silnik
   obalania wiarygodności (cross-fact, `danaco-tool-korelacje`).

6. **Ocena BLOKUJE wstrzymuje.** Res iudicata `BLOKUJE` = wstrzymanie kontynuacji pipeline
   do decyzji prowadzącego (STOP konsultacyjny, nie automatyczny FAIL terminalny).

7. **Bramka 7 — częściowa POMINIĘTA.** POMINIĘTA dotyczy WYŁĄCZNIE części cross-portfolio;
   res iudicata/litispendencja/386 §6 są zawsze oceniane (nie podlegają pominięciu).

---

## Metodyka (learning) — P3: dlaczego osąd, nie spis

```
INWENTARYZACJA (źle):  „Sprawa X i Y dotyczą tego samego podmiotu."
OCENA (P3, dobrze):    „W sprawie X sąd uznał oświadczenie podmiotu z 2019 r. za nieważne
                        — TEN SAM wzorzec nieważności WZMACNIA naszą linię: przeciwnik nie
                        może twierdzić przeciwnie bez popadnięcia w sprzeczność (sygnał P1)."
```

Hierarchia badania:
```
1. BLOKADY FORMALNE  (nadrzędne — decydują CZY w ogóle)
     res iudicata (366) · litispendencja (192) · 386 §6
2. POWIĄZANIA INSTANCYJNE  (które ogniwa już rozstrzygnięte → ratio)
3. CROSS-PORTFOLIO  [warunkowy — sygnał systemowy P1]
     wzmacniają[] / osłabiają[] — KONKRETNE wnioski, nie lista
```

Kontrprzykład (FAIL P3): wypisać 12 spraw podmiotu bez oceny. Poprawnie: wskazać 2 sprawy
tworzące wzorzec sprzeczności użyteczny w cross-fact (P1) i 1 rodzącą ryzyko (do EV).

---

## Stan TBD

> ⚠ Pełne M4 wymaga **portfolio-indeksu** (TBD-02, priorytet WYSOKI) i ustalenia
> granularności indeksu (TBD-04, priorytet ŚREDNI). Bez indeksu komponent działa w trybie
> ograniczonym: blokady formalne ZAWSZE, cross-portfolio POMINIĘTA. Szczegóły i warunki
> zamknięcia: [`TBD.md`](TBD.md) oraz `../../../tbd/tbd-02-portfolio-indeks.md`.

---

## Powiązania

- Moduł źródłowy: [`../../../stages/case/modules/danaco-mod-korelacje.md`](../../../stages/case/modules/danaco-mod-korelacje.md)
- Learning: [`../../../stages/case/learning/korelacje-i-res-iudicata.md`](../../../stages/case/learning/korelacje-i-res-iudicata.md)
- TBD repo: `../../../tbd/tbd-02-portfolio-indeks.md` · `../../../tbd/tbd-04-korelacje-granularnosc.md`
- Poprzedni: [`../danaco-terminy/SKILL.md`](../danaco-terminy/SKILL.md) · [`../danaco-koszty/SKILL.md`](../danaco-koszty/SKILL.md)
- Kontrakt wywołania: [`contract.md`](contract.md) · Znacznik: [`TBD.md`](TBD.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
