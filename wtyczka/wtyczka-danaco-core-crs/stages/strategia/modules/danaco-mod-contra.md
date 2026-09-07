---
name: danaco-mod-contra
description: >-
  Specyfikacja modułu M1 etapu strategia budującego dla każdej linii
  argumentacyjnej przeciwnika kontrargument w sześciu wymiarach:
  faktycznym, prawnym, dowodowym, proceduralnym, konstytucyjnym i
  strategicznym. Opisuje krok po kroku sposób formułowania riposty i oceny
  ryzyka procentowego, mapowanie kontrargumentów w grafie sprawy i kotwicach
  ratio, budowę rankingu zagrożeń zasilającego armatę i prognozę, warunki
  bramki 7 oraz zasady oznaczania wymiaru N/D i weryfikacji w delcie.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — danaco-mod-contra (Kontrargumentacja — macierz 6 wymiarów)

> Inwariant: **P6 — macierz reżim×podstawa** (rozszerzona o wymiary ataku) · graf sprawy (R8/R9 spójność)

---

## Przynależność

Etap: `danaco-strategia` | Sekwencja: **M1 z M5** | Bramka: **7**

Pierwszy moduł strategii. Otwiera oś defensywno-ofensywną: zanim zbudujemy własny cios (M2 armata), musimy wiedzieć, **co przeciwnik powie** i **na ilu płaszczyznach da się go obalić**. M1 dostarcza macierz zagrożeń, którą M2 zamienia w jeden skupiony cios.

---

## Cel

Zbudować dla **każdej** linii argumentacyjnej strony przeciwnej kontrargument w **sześciu wymiarach**, z ripostą i oceną ryzyka, zmapować je w grafie sprawy i zbudować **ranking zagrożeń** (które kontrargumenty przeciwnika są najgroźniejsze).

---

## Warunek aktywacji

**ZAWSZE** (bieg bazowy i delta). W biegu bazowym: pełna macierz dla każdej linii przeciwnika. W delta: weryfikacja, czy nowe okoliczności dodają wymiary ataku albo zmieniają riposty/ryzyka.

---

## Metodyka prawnicza — sześć płaszczyzn obalenia argumentu

Dobry prawnik nie odpowiada na argument przeciwnika **jednym** sposobem — sprawdza, czy nie da się go obalić na sześciu różnych płaszczyznach jednocześnie. Im więcej płaszczyzn, tym trudniej przeciwnikowi się obronić: kontrargument faktyczny może być obalony nowym dowodem, ale kontrargument prawny i proceduralny stoją niezależnie.

| Wymiar | Co atakuje | Pytanie diagnostyczne | Riposta | Ocena ryzyka |
|---|---|---|---|---|
| **FAKTYCZNY** | błąd w ustaleniu faktu | „Czy fakt, na którym opiera się argument, jest zgodny z aktami?" | konkretna rozbieżność z aktami + pinpoint (W2) | % ryzyka uznania faktu przez sąd |
| **PRAWNY** | błąd kwalifikacji / wykładni | „Czy przeciwnik dobrał właściwą normę i właściwie ją czyta?" | wskazanie właściwej normy z bazy LEX | % skuteczności riposty prawnej |
| **DOWODOWY** | słabość dowodu | „Czy teza ma pokrycie dowodowe, czy jest gołosłowna?" | wniosek dowodowy zamykający lukę / zarzut niedopuszczalności | % szansy obalenia dowodu |
| **PROCEDURALNY** | uchybienie procesowe | „Czy w toku doszło do uchybienia o skutku dla sprawy?" | skutek uchybienia (np. art. 379 KPC — nieważność, art. 162 KPC — zastrzeżenie) | % ryzyka kwalifikacji uchybienia |
| **KONSTYTUCYJNY** | naruszenie praw strony | „Czy argument nie narusza praw konstytucyjnych (art. 32, 45 Konstytucji)?" | wzorzec kontrolny + test proporcjonalności | % szansy uwzględnienia przez sąd/TK |
| **STRATEGICZNY** | cel retoryczny | „Co przeciwnik chce **naprawdę** osiągnąć tym argumentem?" | jak wypalić cel — kontr-narracja | % skuteczności neutralizacji |

### Dlaczego sześć, a nie jeden

Argument przeciwnika to **konstrukcja wielopoziomowa**: opiera się na fakcie (poziom faktyczny), kwalifikuje go normą (prawny), powołuje dowód (dowodowy), wnosi w określonym trybie (proceduralny), w kontekście praw stron (konstytucyjny) i z określonym celem (strategiczny). Atak tylko na jeden poziom zostawia pozostałe nietknięte. Macierz zmusza do systematycznego sprawdzenia **wszystkich** — to dyscyplina, nie ozdoba.

```
ARGUMENT PRZECIWNIKA
  ├─ FAKT ────────── czy zgodny z aktami?           → riposta faktyczna
  ├─ NORMA ───────── czy właściwa i dobrze czytana? → riposta prawna
  ├─ DOWÓD ───────── czy ma pokrycie?               → riposta dowodowa
  ├─ TRYB ────────── czy bez uchybień?              → riposta proceduralna
  ├─ PRAWA STRON ─── czy nie narusza Konstytucji?   → riposta konstytucyjna
  └─ CEL ─────────── co naprawdę chce osiągnąć?     → kontr-narracja
```

---

## Skille (bieg bazowy) — instrukcja krok po kroku

1. Z `vault.akta.dekompozycja_narracji` odczytaj listę linii argumentacyjnych przeciwnika (produkt 6-wymiarowej analizy narracji z etapu akta).
2. Dla każdej linii przejdź **wszystkie sześć** wymiarów. Jeśli wymiar nie ma zastosowania — oznacz `N/D` **z uzasadnieniem** (NIE pomijaj milcząco).
3. Dla każdego wykrytego kontrargumentu sformułuj:
   - **ripostę** — czym go obalamy (konkret + podstawa, nie ogólnik),
   - **ocenę ryzyka** (%) — jak prawdopodobne, że sąd kupi argument przeciwnika *mimo* riposty.
4. Zmapuj kontrargumenty jako węzły w grafie sprawy (`danaco-tool-sprawa-podgraf`); riposta → kotwica w `vault.ratio` (S1-A …).
5. Zbuduj **ranking zagrożeń** — sortuj malejąco po `ryzyko × waga`. Najgroźniejszy kontrargument przeciwnika wskazuje, gdzie M2 (armata) i M4 (prognoza pesymistyczna) muszą być najmocniejsze.

### Kontrprzykład (czego NIE robić)

> „Twierdzenie przeciwnika jest bezzasadne." — to **nie jest** kontrargument, to brak kontrargumentu.

Kontrargument wskazuje **wymiar** (np. FAKTYCZNY), **konkret** (rozbieżność z k. 47 akt) i **skutek** (fakt nieudowodniony → teza upada). Riposta bez pinpointu i bez podstawy = retoryka, nie strategia.

---

## Skille (delta) — weryfikacja per moduł

```
ZAWSZE: czy nowe okoliczności (zapalnik):
  - dodają NOWY wymiar ataku przeciwnika (np. nowy dowód → wymiar dowodowy),
  - wzmacniają/osłabiają istniejącą ripostę (ponowne przeliczenie ryzyko_pct),
  - zmieniają ranking zagrożeń.
Klasa C (niekorzystny wyrok): NOWA macierz — „jak sąd II inst. będzie BRONIŁ wyroku I inst."
  (analiza adwersaryjna: co sąd wyższy zrobi z naszym argumentem).
Wynik: KORYGUJ (zmiana ryzyk/ripost) lub UZUPEŁNIJ (nowe wymiary) lub UTRZYMAJ.
```

---

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-lex-szukaj` | READ — fraza/artykuł per kontrargument | właściwa norma do riposty prawnej |
| `danaco-tool-lex-wiernosc` | READ — cytat + pinpoint | weryfikacja brzmienia 1:1 (przygotowanie bramki 8) |
| `danaco-tool-sprawa-podgraf` | WRITE — węzły + krawędzie | mapowanie kontrargumentów w grafie sprawy |
| `danaco-tool-gate-audyt` | bramka 7 | spójność grafu kontrargumentów |

---

## Dane wejściowe modułu

```
vault.akta.dekompozycja_narracji   — linie argumentacyjne przeciwnika (6-wym. analiza)
vault.akta.mapa_dowodowa           — ciężar dowodu + luki (do riposty dowodowej)
vault.ratio.subsumpcja             — kotwice 5-elementowe (do mapowania ripost)
vault.ratio.orzecznictwo           — autorytety do riposty prawnej
```

---

## Dane wyjściowe modułu

```
danaco-agent-vault (strategia).kontrargumentacja:
    macierz_6w:        {faktyczny, prawny, dowodowy, proceduralny, konstytucyjny, strategiczny}
                       — każdy: {atak_przeciwnika, riposta, ryzyko_pct}
    mapowanie:         riposta → kotwica vault.ratio + węzeł grafu
    ranking_zagrozen:  [{wymiar, waga, ryzyko_pct}] malejąco
```

---

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **7** | macierz kompletna (6 wymiarów, N/D jawne); każda riposta ma podstawę i pinpoint; graf spójny (brak węzła-sieroty) | jeśli linia przeciwnika nieznana (brak dekompozycji akta) → POMINIĘTA z jawną adnotacją, NIE symuluje PASS |

---

## Uwagi implementacyjne

- **N/D ≠ pominięcie.** Wymiar bez zastosowania wymaga jednozdaniowego uzasadnienia (np. „KONSTYTUCYJNY — N/D: spór czysto kontraktowy, brak wzorca kontrolnego").
- **Riposta dowodowa a ciężar dowodu (art. 6 KC, art. 232 KPC):** zanim zaproponujesz wniosek dowodowy, sprawdź, na kim spoczywa ciężar — riposta „brak dowodu" działa tylko, gdy ciężar po stronie przeciwnika.
- **Wymiar proceduralny — pułapka prekluzji (art. 162 KPC):** uchybienie procesowe trzeba zastrzec do protokołu, inaczej zarzut przepada. Riposta proceduralna musi uwzględniać, czy zastrzeżenie zgłoszono.
- **Ranking zagrożeń zasila M2 i M4:** najgroźniejszy kontrargument = priorytet armaty (jeśli to punkt nośny) lub baza scenariusza pesymistycznego prognozy.

---

## Powiązania

- Etap: [`../SKILL.md`](../SKILL.md) · Kontrakt M1: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md) (sekcja 3, M1)
- Następny moduł: [`danaco-mod-armata.md`](danaco-mod-armata.md) (ranking zagrożeń → wybór punktu nośnego)
- Learning: [`../learning/macierz-6-wymiarow.md`](../learning/macierz-6-wymiarow.md)
- Vault: [`../vault-schema.md`](../vault-schema.md) (`kontrargumentacja`)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
