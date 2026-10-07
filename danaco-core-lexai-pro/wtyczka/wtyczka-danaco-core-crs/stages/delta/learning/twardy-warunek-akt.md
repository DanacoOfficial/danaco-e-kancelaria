---
name: twardy-warunek-akt
description: >-
  Dokument edukacyjny tłumaczący twardy warunek powrotu do akt jako sztywną regułę if/then
  orchestratora, nie uznaniową decyzję agenta pod presją czasu. Przedstawia trójstan z domniemaniem
  FALSE (zaufaj projekcji vault) i eskalacją przez UNCERTAIN do TRUE przy jednoznacznej luce
  faktycznej, filtr relacyjny wobec streszczenia akt z pułapką zatrutego streszczenia oraz gradację
  głębokości G1-G2-G3 wedle wagi zapalnika (G3 obligatoryjnie dla niekorzystnego wyroku). Zamyka
  kontrprzykładami błędów.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# LEARNING ③ — Twardy Warunek Powrotu do Akt: kiedy obligatoryjny

> Powiązania: [`../twardy-warunek-akt.md`](../twardy-warunek-akt.md) · [`delta-overview.md`](delta-overview.md) · [`sad-jako-adwersarz.md`](sad-jako-adwersarz.md)

---

## 1. Po co w ogóle warunek

Vault to **wierna projekcja** sprawy — szybka, ale **wtórna** wobec akt. Pytanie delty: czy zaufać
projekcji (vault + streszczenia), czy wrócić do **źródła** (akta, OCR, dekonstrukcja)? Powrót jest
kosztowny, więc nie robimy go odruchowo — ale jego pominięcie tam, gdzie był konieczny, grozi utratą
faktu, a wraz z nim — **prekluzją** (art. 217 §2 KPC, art. 381 KPC).

> **Dlaczego warunek jest TWARDY, nie uznaniowy.** Gdyby zależał od „wyczucia" agenta, agent pod presją
> pominąłby go w pośpiechu. Kodujemy go jako sztywny `if/then` na poziomie **orchestratora** —
> kompetencja przeniesiona poza agenta, wynik OBOWIĄZUJE agenta.

---

## 2. Trójstan z domniemaniem FALSE — mapa myślenia

```
DOMNIEMANIE: FALSE  (zaufaj vault — to oszczędność proporcjonalna)
        │
   sygnał luki faktycznej?
        ├─ brak                     → FALSE     (start od vault + streszczenia)
        ├─ słaby/niepewny           → UNCERTAIN → shallow-scan rozstrzyga (→FALSE / →TRUE)
        └─ jednoznaczna luka        → TRUE      → gradacja G1/G2/G3 (obligatoryjnie)
```

> Trójstan ratuje przed dwiema skrajnościami: nadmiarem (każda delta = pełne akta = nieefektywność) i
> niedomiarem (nigdy nie wracamy = utrata faktów). UNCERTAIN to **tani test pośredni**, który sam
> kieruje dalej.

---

## 3. Filtr relacyjny — i jego pułapka

Filtr pyta: czy nowy fakt **koreluje** ze streszczeniem akt (`danaco-index`)? Jeśli streszczenie
pokrywa temat i jest wiarygodne — wystarczy płytko.

> **PUŁAPKA „streszczenie zatruwa".** Jeśli streszczenie powstało wadliwie (niepełne / TBD), oparcie
> się na nim (shallow) **utrwali błąd**. Reguła brzegowa: streszczenie = TBD / brak → ZAWSZE pełny test
> (nie ufaj proxy, gdy proxy jest podejrzane).

---

## 4. Gradacja głębokości — proporcjonalność

| Zapalnik | Głębokość | Dlaczego |
|---|---|---|
| Krótkie postanowienie 1-str. | G1 (→G2) | mało treści, szybka weryfikacja |
| Wyrok z uzasadnieniem | G2 obligatoryjnie | rozumowanie sądu wymaga lektury dokumentów |
| Stagnacja (klasa E) | G1 + test terminów | liczy się czas, nie nowy dokument |
| Nowa opinia biegłego | G2 (→G3 jeśli rozbieżna z aktami) | konfrontacja opinii z materiałem |
| **Niekorzystny wyrok (klasa C)** | **G3 ZAWSZE** | pełna rekonstrukcja → zaskarżenie |

---

## 5. G3 — głębokie zejście (jak to robić)

```
WSZYSTKIE dokumenty: pdf-tekst + ocr-pdf + compas + diagnostic
3-krotne warstwowe filtrowanie KAŻDEGO zdania:
   W1: czy zdanie odnosi się do nowego zapalnika?
   W2: jakie skutki procesowe może wywołać nowy materiał?
   W3: czy może OBALIĆ negatywny skutek procesowy z zapalnika?
DEKONSTRUKCJA do pojedynczego przecinka.
```

> To technika „przeczesywania" akt znana z poważnych spraw odwoławczych: szuka się **każdego** detalu,
> który da się obrócić w argument. W klasie C to różnica między apelacją skuteczną a pozorną.

---

## 6. Kontrprzykłady

> **„Vault mówi wszystko, nie wracam do akt."** Czasem prawda (FALSE), ale przy wyroku z uzasadnieniem
> — BŁĄD: rozumowanie sądu nie jest w projekcji, tylko w dokumencie. G2/G3.

> **„UNCERTAIN → od razu G3, dla pewności."** Nieproporcjonalne — UNCERTAIN rozstrzyga shallow-scan
> (tani). G3 to ostateczność dla TRUE z ciężkim zapalnikiem.

> **„Streszczenie pokrywa temat → na pewno FALSE."** Uwaga na zatrucie: jeśli streszczenie wadliwe,
> shallow utrwali błąd. Brak/TBD → pełny test mimo pozornego pokrycia.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
