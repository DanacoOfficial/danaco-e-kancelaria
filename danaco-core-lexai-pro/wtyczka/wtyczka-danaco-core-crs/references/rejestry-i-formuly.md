---
name: rejestry-i-formuly
description: >-
  Kalkulator i atlas proceduralny pipeline'u: metodyka liczenia WPS wg art. 19-25
  KPC, opłaty sądowe stosunkowe i stałe z UKSC (5% WPS, cap 200 000 zł), siatka
  stawek pełnomocnika z rozporządzeń MS wg progów WPS, ryzyko kosztowe art. 98
  KPC do modelu EV strategii, zwolnienie od kosztów, rejestr terminów zaskarżenia
  KPC/KPK/PPSA/KPA, właściwość rzeczowa sądów, kanały doręczeń oraz worked
  example przebudowy liczb vault w petitum i akapit kosztowy pisma.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# References ① — Rejestry, formuły obliczeniowe i katalogi procesowe

> Warstwa wiedzy twardej (liczbowej i rejestrowej). To jest **kalkulator i atlas
> proceduralny** całego pipeline: WPS, opłaty, terminy, stawki pełnomocnika, rejestry
> sądów / organów / reżimów. Konsumują go: `danaco-case` (M2/M3 — forum, WPS, koszty,
> terminy), `danaco-strategia` (M4 — EV i ryzyko kosztowe), `danaco-redakcja`
> (M1 brief, M6 doręczenia). Reguła naczelna: **liczby liczy się RAZ, na wejściu
> (`danaco-case`), i propaguje przez vault — nigdy nie przelicza ich od nowa później**
> (rozjazd = błąd architektury, P2 — progi ilościowe egzekwowane).

---

## 0. Po co ten dokument istnieje (rola i metodyka)

Pismo procesowe upada nie tylko na argumencie — upada na **liczbie i rejestrze**:
zła wartość przedmiotu sporu kieruje pozew do niewłaściwego sądu (zwrot, art. 200 KPC),
zaniżona opłata skutkuje wezwaniem do uzupełnienia pod rygorem zwrotu (art. 130 KPC),
spóźniony termin = bezpowrotna utrata środka (prekluzja). Te elementy są **twarde,
sprawdzalne i bezlitosne** — sąd nie negocjuje ich jak argumentu. Dlatego Danaco
traktuje warstwę liczbowo-rejestrową jako **bramki KRYTYCZNE 0 i 1** (reżim/dopuszczalność,
terminy/koszty), nie jako formalność.

Metodyka: agent NIE pamięta stawek „z głowy". Każda kwota i każdy próg pochodzi
z aktualnej podstawy (UKSC, rozporządzenia MS) weryfikowanej przez `danaco-lex`
(R1 SENTINEL-TEMPORALNY: stawka musi obowiązywać w dacie czynności). Ten dokument
podaje **wzory, strukturę i logikę** obliczenia — konkretne kwoty zawsze potwierdzasz
w bazie, bo ulegają nowelizacji.

```
   ZDARZENIE / ROSZCZENIE
        │
        ▼
   [WPS]  ──► [OPŁATA] ──► [WYNAGRODZENIE] ──► [RYZYKO KOSZTOWE 98 KPC]
        │         │              │                     │
        └─────────┴──────────────┴─────────────────────┘
                            │
                            ▼
              vault.case.koszty  (jedyne źródło prawdy)
                            │
              ┌─────────────┴─────────────┐
              ▼                           ▼
     danaco-strategia (EV)        danaco-redakcja (opłata w piśmie)
```

---

## 1. WPS — wartość przedmiotu sporu (fundament wszystkiego)

WPS to **liczba-matka**: wyznacza opłatę, właściwość rzeczową sądu i stawkę pełnomocnika.
Błąd WPS kaskaduje na trzy bramki naraz (M2 forum, M3 koszty, M4 redakcja).

### 1.1 Formularz obliczeniowy WPS

```
ROSZCZENIE PIENIĘŻNE (art. 19 § 1 KPC):
    WPS = kwota dochodzonego roszczenia głównego
    WYKLUCZ (art. 20 KPC): odsetki, koszty procesu, pożytki — NIE wliczasz
    kilka roszczeń jednego powoda (art. 21 KPC): SUMA wartości

ROSZCZENIE NIEPIENIĘŻNE:
    najem / dzierżawa (art. 23 KPC):
        czas oznaczony → suma czynszu za sporny okres, MAX 1 rok
        czas nieoznaczony → czynsz za 3 miesiące
    własność / posiadanie nieruchomości (art. 24 KPC):
        wartość przedmiotu (cena rynkowa nieruchomości / jej części spornej)
    służebność (art. 25 KPC): połowa wartości nieruchomości obciążonej (regułowo)

POSTĘPOWANIE SĄDOWOADMINISTRACYJNE:
    wartość przedmiotu skargi (jeśli majątkowy); inaczej wpis stały

KONTROLA WPS (art. 25 KPC): sąd może sprawdzić/ustalić WPS z urzędu
    → zaniżenie celowe = ryzyko sprawdzenia + uzupełnienia opłaty
```

> **WPS = próg właściwości rzeczowej.** Granica SR/SO w sprawach majątkowych
> (art. 17 pkt 4 KPC — sprawdź aktualny próg w LEX, historycznie 75 000 → 100 000 zł).
> Przekroczenie progu przy zaadresowaniu do SR = zwrot pozwu. To jest sprzężenie
> **M3(WPS) ↔ M2(forum)** — nie da się ich rozdzielić.

---

## 2. Opłaty sądowe — UKSC (ustawa z 28.07.2005 o kosztach sądowych w sprawach cywilnych)

### 2.1 Typy opłat

```
OPŁATA STOSUNKOWA (art. 13 UKSC — sprawy majątkowe):
    opłata = 5% × WPS
    min. 30 zł   ·   max 200 000 zł
    Przykład:  WPS 150 000 zł → 5% = 7 500 zł
               WPS 6 000 000 zł → 5% = 300 000 zł → CAP 200 000 zł

OPŁATA STAŁA (art. 14 UKSC — sprawy niemajątkowe i wskazane):
    kwota sztywna per typ sprawy (od ... do 10 000 zł), ustalona ustawowo

OPŁATA TYMCZASOWA / PODSTAWOWA:
    gdy nie da się ustalić WPS na wejściu (art. 15, art. 14 UKSC)
```

### 2.2 Opłaty od środków zaskarżenia i wniosków (struktura — kwoty z LEX)

| Pismo | Reguła opłaty | Podstawa |
|---|---|---|
| Apelacja | jak od pozwu (stosunkowa/stała wg WPS zaskarżenia) | art. 18 UKSC |
| Zażalenie | 1/5 opłaty od pozwu | art. 19 ust. 3 UKSC |
| Skarga kasacyjna | jak od apelacji (jak od pozwu) | art. 18 UKSC |
| Wniosek o zabezpieczenie (przed pozwem) | 1/4 opłaty stosunkowej, min. 30 zł | art. 69 UKSC |
| Sprzeciw / zarzuty od nakazu (EPU/nakazowe) | reguły szczególne per tryb | UKSC |
| Skarga do WSA | wpis stały lub stosunkowy | rozp. RM (PPSA) |
| Skarga kasacyjna do NSA | 1/2 wpisu od skargi do WSA | rozp. RM |

> **Pułapka:** opłata liczona od **WPS zaskarżenia**, nie od pierwotnego WPS pozwu.
> Apelacja co do 40 000 zł z wyroku na 150 000 zł → opłata od 40 000 zł.

---

## 3. Wynagrodzenie pełnomocnika — rozporządzenia MS (radcy / adwokaci)

Stawka minimalna jest **funkcją WPS** (sprawy majątkowe) lub **typu sprawy**
(niemajątkowe). Dwa równoległe rozporządzenia Ministra Sprawiedliwości — opłaty za
czynności **radców prawnych** i za czynności **adwokatów** — mają tożsamą siatkę stawek.

### 3.1 Siatka progowa (struktura; weryfikuj aktualne kwoty w LEX)

```
WPS                         → stawka minimalna (kierunek progresji)
─────────────────────────────────────────────────────────────────
do 500 zł                   → stawka stała niska
500 – 1 500 zł              → ↑
1 500 – 5 000 zł            → ↑
5 000 – 10 000 zł           → ↑
10 000 – 50 000 zł          → ↑
50 000 – 200 000 zł         → stawka rosnąca progowo (typowy przedział spraw)
200 000 – 2 000 000 zł      → ↑
2 000 000 – 5 000 000 zł    → ↑
powyżej 5 000 000 zł        → stawka maksymalna w siatce
```

### 3.2 Mnożniki instancyjne i czynnościowe

```
I instancja                              → stawka bazowa (100%)
postępowanie apelacyjne                  → 50% / 75% stawki
    (75% jeśli pełnomocnik prowadził też I inst.; 50% jeśli nie — sprawdź rozp.)
postępowanie zażaleniowe                 → 25% / 50% stawki
skarga kasacyjna + post. przed SN        → 75% stawki (sporządzenie + udział)
postępowanie zabezpieczające/egzekucyjne → ułamek per rozp.
podwyższenie za zawiłość (art. 109 §2 KPC / §15 rozp.) → do wielokrotności stawki
```

> **Reguła do EV:** wynagrodzenie pełnomocnika występuje DWUKROTNIE w modelu —
> jako **koszt własny** (płacisz swojemu) i jako **ryzyko** (przy przegranej zwracasz
> przeciwnikowi wg norm przepisanych, art. 98 § 3 KPC). Oba człony do `vault.case.koszty`.

---

## 4. Ryzyko kosztowe — art. 98 KPC (wejście do modelu EV strategii)

```
ZASADA ODPOWIEDZIALNOŚCI ZA WYNIK (art. 98 § 1 KPC):
    strona przegrywająca zwraca przeciwnikowi koszty celowego dochodzenia praw

RYZYKO KOSZTOWE = opłata przeciwnika + jego wynagrodzenie pełn. (wg norm) + wydatki
                  (biegli, tłumaczenia, dojazdy zasądzalne)

MODYFIKACJE:
    art. 100 KPC  → stosunkowe rozdzielenie przy częściowej wygranej
    art. 101 KPC  → koszty przy uznaniu powództwa przy pierwszej czynności
    art. 102 KPC  → zasada słuszności (sąd może nie obciążać przegranego)
    art. 103 KPC  → koszty wywołane niesumiennym postępowaniem
```

Bez składnika ryzyka kosztowego model EV **przeszacowuje** wartość linii — strategia
musi widzieć pełną ekspozycję przy przegranej. To jedyne miejsce, gdzie liczba z case
bezpośrednio wchodzi do formuły `S = 0.4·min(ogniwa) + 0.6·EV` (P8).

---

## 5. Zwolnienie od kosztów (art. 100–124 UKSC)

```
PRZESŁANKA (osoba fizyczna): brak możliwości poniesienia kosztów bez uszczerbku
            dla koniecznego utrzymania siebie i rodziny (oświadczenie majątkowe)
PRZESŁANKA (osoba prawna):   brak dostatecznych środków
ZAKRES: całkowite / częściowe; obejmuje opłaty i/lub wydatki
```

> **Pułapka krytyczna (art. 108 UKSC):** zwolnienie od kosztów sądowych NIE zwalnia
> z obowiązku **zwrotu kosztów przeciwnikowi** przy przegranej. Ryzyko z art. 98 KPC
> pozostaje. Mylenie tych dwóch = błąd w prognozie kosztowej.

---

## 6. Rejestr terminów procesowych (kaskada — `danaco-terminy`)

Terminy są **materialne** (prekluzja, nieprzywracalne — np. zawity termin zaskarżenia)
albo **procesowe** (możliwe przywrócenie, art. 168 KPC). Punkt startu liczenia =
zwykle **doręczenie** (orzeczenia z uzasadnieniem) lub zdarzenie.

### 6.1 Rejestr terminów zaskarżenia (najczęstsze — weryfikuj per sprawa)

| Środek | Termin | Start biegu | Podstawa |
|---|---|---|---|
| Apelacja (KPC) | 2 tygodnie | doręczenie wyroku z uzasadnieniem | art. 369 KPC |
| Wniosek o uzasadnienie (KPC) | 1 tydzień | ogłoszenie/doręczenie | art. 328 KPC |
| Zażalenie (KPC) | 1 tydzień | doręczenie postanowienia | art. 394 KPC |
| Skarga kasacyjna (KPC) | 2 miesiące | doręczenie orzeczenia SA z uzasad. | art. 398⁵ KPC |
| Apelacja (KPK) | 14 dni | doręczenie wyroku z uzasadnieniem | art. 444 KPK |
| Skarga do WSA | 30 dni | doręczenie aktu/rozstrzygnięcia | art. 53 PPSA |
| Skarga kasacyjna (NSA) | 30 dni | doręczenie orzeczenia WSA z uzasad. | art. 177 PPSA |
| Sprzeciw od decyzji adm. (odwołanie) | 14 dni | doręczenie decyzji | art. 129 KPA |

### 6.2 Reguły liczenia (art. 165 KPC / art. 57 KPA)

```
termin w dniach     → nie wlicza się dnia zdarzenia początkowego
termin w tygodniach → kończy się z upływem dnia odpowiadającego nazwą
termin w miesiącach → kończy się z upływem dnia o tej samej liczbie
koniec w sobotę/niedzielę/święto → przesunięcie na najbliższy dzień roboczy
zachowanie terminu (art. 165 §2 KPC): nadanie w placówce Poczty Polskiej =
    zachowanie terminu (data stempla), analogicznie kanały elektroniczne
```

> **R1 SENTINEL-TEMPORALNY:** termin liczony jest od KONKRETNEJ daty doręczenia
> zarejestrowanej w `danaco-terminy` — nie od daty wyroku, nie „mniej więcej".
> Doręczenie zastępcze (art. 139 KPC) liczy się mimo nieodebrania.

---

## 7. Rejestr sądów, organów i reżimów procesowych

### 7.1 Właściwość rzeczowa (który sąd I instancji)

```
CYWILNE:
    Sąd Rejonowy   → zasada (sprawy do progu WPS; określone kategorie)
    Sąd Okręgowy   → WPS powyżej progu (art. 17 pkt 4 KPC); sprawy z art. 17
                     (prawa niemajątkowe, prawa autorskie, prasowe, o ubezwłasn.)
KARNE:
    Sąd Rejonowy   → zasada
    Sąd Okręgowy   → zbrodnie i sprawy z art. 25 KPK
ADMINISTRACYJNE:
    WSA            → I instancja (skargi na akty/czynności organów)
    NSA            → instancja kasacyjna
```

### 7.2 Macierz reżim × organ × podstawa zaskarżenia (P6)

```
REŻIM          ORGAN I INST.   ŚRODEK            PODSTAWY (rdzeń)
─────────────────────────────────────────────────────────────────────────
KPC (cywilny)  SR / SO         apelacja          art. 368 §1 KPC; nieważność 379
                               zażalenie         art. 394 KPC
               SA → SN         skarga kasacyjna  art. 398³ KPC (mat. + proc. z wpływem)
KPK (karny)    SR / SO         apelacja          art. 438 KPK; bezwzgl. 439 KPK
ADM (KPA)      organ I st.     odwołanie         art. 127 KPA → SKO/organ wyższy
PPSA (sądadm.) WSA             skarga            art. 145 §1 PPSA
               WSA → NSA       skarga kasacyjna  art. 174 PPSA (mat. + proc. z wpływem)
```

### 7.3 Rejestr kanałów doręczeń (M6 redakcji — `danaco-doreczenia`)

```
e-Doręczenia (ustawa z 18.11.2020)   → podmioty publiczne (ADE)
Portal Informacyjny / Sąd Online     → sądy powszechne (pełnomocnicy zawodowi)
EPU (e-sąd, Lublin)                  → elektroniczne post. upominawcze
ePUAP / pismo ogólne                 → organy administracji
Tradycyjne (Poczta Polska / komornik)→ gdy brak kanału elektronicznego
```

---

## 8. Pełny model kosztowy linii — eksport do strategii (wzorzec)

```
koszty = {
    wps:                  150 000 zł      (art. 19 §1 KPC; bez odsetek/kosztów)
    oplata:                 7 500 zł      (5%, art. 13 UKSC)
    wynagrodzenie_wlasne:  ~X zł          (siatka rozp. MS wg WPS)
    ryzyko_kosztowe:       ~Y zł          (opłata + wynagr. przeciwnika, art. 98)
    zwolnienie:            false          (art. 108 UKSC: ryzyko 98 i tak zostaje)
    forum:                 SO [WPS > próg art. 17 pkt 4]
    termin_zaskarzenia:    [jeśli środek] art. 369 KPC — 2 tyg. od doręczenia
}
→ strategia: EV = P(wygrana)·(WPS odzyskane − koszty własne)
                − P(przegrana)·(koszty własne + ryzyko_kosztowe)
```

---

## 9. Wzorzec rozumowania (krok po kroku — sprawa majątkowa 150 000 zł)

> 1. **WPS:** roszczenie główne 150 000 zł; odsetek nie wliczam (art. 20 KPC) → 150 000 zł.
> 2. **Forum:** 150 000 zł > próg → **SO** (art. 17 pkt 4 KPC). Bramka 0/M2.
> 3. **Opłata:** 5% × 150 000 = **7 500 zł** (art. 13 UKSC); poniżej capu 200 000.
> 4. **Wynagrodzenie własne:** przedział 50 000–200 000 → stawka z siatki MS (potwierdź LEX).
> 5. **Ryzyko 98 KPC:** przy przegranej zwracam opłatę + wynagrodzenie przeciwnika.
> 6. **Eksport:** zapisuję komplet do `vault.case.koszty`. **NIE liczę EV** — to robi strategia.
> 7. **Termin (jeśli zaskarżenie):** rejestruję datę doręczenia → kaskada terminowa.

---

## 9a. WORKED EXAMPLE — surowe liczby vault → petitum i koszty prozą (PRZED / PO)

Liczby z `vault.case.koszty` są **danymi** — kwota, próg, data, stawka. Redakcja przekuwa je w
**precyzyjny język żądania**: kwota cyframi i słownie, podstawa i okres odsetek, podstawa kosztów. Błąd
formy tu jest równie kosztowny jak błąd liczby — żądanie nieprecyzyjne grozi nierozpoznaniem części
roszczenia (art. 321 § 1 KPC). Ten przykład pokazuje przebudowę liczb w petitum i akapit kosztowy.

**① PRZED — wynik liczbowy z vault (forma robocza, dane z case):**

```
vault.case.koszty (sprawa gospodarcza, roszczenie kontraktowe):
  wps:               85 000 zł          [art. 19 §1 KPC; bez odsetek — art. 20]
  oplata:            4 250 zł           [5% × WPS, art. 13 UKSC]
  roszczenie_glowne: 85 000 zł
  odsetki:           ustawowe za opóźnienie w transakcjach handlowych
  data_wymagalnosci: 2.03.2025          [dzień po terminie zapłaty 1.03.2025]
  koszty_zastepstwa: wg norm przepisanych  [siatka rozp. MS, przedział 50–200k]
  podstawa_kosztow:  art. 98 KPC        [odpowiedzialność za wynik]
  forum:             SR/SO wg progu art. 17 pkt 4 KPC
```

**② PO — petitum i akapit kosztowy prozą (poziom ELITARNY, sekcja D/E pisma):**

> **Petitum:**
>
> Wnoszę o:
>
> 1. zasądzenie od pozwanego Jana Nowaka na rzecz powoda ALFA sp. z o.o. kwoty 85 000,00 zł
>    (osiemdziesiąt pięć tysięcy złotych) wraz z odsetkami ustawowymi za opóźnienie w transakcjach
>    handlowych liczonymi od dnia 2 marca 2025 r. do dnia zapłaty;
> 2. zasądzenie od pozwanego na rzecz powoda kosztów procesu, w tym kosztów zastępstwa procesowego,
>    według norm przepisanych.
>
> **Uzasadnienie żądania odsetkowego (fragment sekcji E):**
>
> Roszczenie stało się wymagalne z upływem umówionego terminu zapłaty, to jest z dniem 1 marca 2025 r.,
> wobec czego od dnia następnego pozwany pozostaje w opóźnieniu. Z uwagi na to, że zobowiązanie wynika z
> transakcji handlowej między przedsiębiorcami, powodowi należą się odsetki ustawowe za opóźnienie w
> transakcjach handlowych, liczone od dnia 2 marca 2025 r. do dnia zapłaty. O kosztach procesu należy
> orzec zgodnie z zasadą odpowiedzialności za wynik (art. 98 k.p.c.), obciążając nimi pozwanego jako
> stronę przegrywającą, w tym kosztami zastępstwa procesowego według norm przepisanych.

**③ Anatomia przebudowy — liczba → język żądania:**

| Dana vault (PRZED) | Operacja redakcyjna | Kształt w piśmie (PO) |
|---|---|---|
| `roszczenie_glowne: 85 000` | kwota **cyframi i słownie** + oznaczenie dłużnika i wierzyciela | „kwoty 85 000,00 zł (osiemdziesiąt pięć tysięcy złotych)" |
| `odsetki: ust. za opóźnienie w transakcjach` | nazwanie **typu** odsetek (nie „ustawowe" ogólnie) | „odsetkami ustawowymi za opóźnienie w transakcjach handlowych" |
| `data_wymagalnosci: 2.03.2025` | **data początkowa + „do dnia zapłaty"**, z uzasadnieniem dnia | „od dnia 2 marca 2025 r. do dnia zapłaty" (bo wymagalność 1.03 → opóźnienie od 2.03) |
| `podstawa_kosztow: art. 98 KPC` | wplecenie zasady odpowiedzialności za wynik | „zgodnie z zasadą odpowiedzialności za wynik (art. 98 k.p.c.)" |
| `oplata: 4 250` (5%×WPS) | **nie** w treści pisma — do załącznika (dowód opłaty) | dowód uiszczenia w sekcji G, nie w petitum |

**④ Reguła.** Liczba w vault jest **policzona raz** (case = jedyne źródło, P2) — redakcja jej **nie
przelicza**, lecz **ubiera w język żądania**. Trzy rzeczy nie wolno zgubić przy przebudowie: (a) kwota
**cyframi i słownie** (art. 187 § 1 pkt 1 KPC — żądanie dokładnie określone); (b) **typ i data
początkowa odsetek** (nie „odsetki ustawowe" bez doprecyzowania — przy transakcjach handlowych to inna
podstawa i stawka); (c) **podstawa kosztów** (art. 98 KPC). Opłata sądowa (5% × WPS) **nie wchodzi do
petitum** — to dowód uiszczenia w załącznikach (sekcja G). Wpisanie WPS lub opłaty w treść żądania to
częsty błąd formy. Pełny petitum w kontekście pisma: [`struktury-pism.md`](struktury-pism.md) §1 (D);
[`wzor-pisma-pelnego.md`](wzor-pisma-pelnego.md) §5.

---

## 10. Listy kontrolne i pułapki

**Checklista wejścia (case, bramki 0–1):**
- [ ] WPS policzony z właściwej podstawy (art. 19–25 KPC), bez odsetek/kosztów (art. 20).
- [ ] Forum dobrane do WPS i kategorii sprawy (art. 17 KPC).
- [ ] Opłata: typ (stała/stosunkowa) + kwota + cap 200 000 zł sprawdzony.
- [ ] Wynagrodzenie własne i ryzyko przeciwnika osobno policzone.
- [ ] Zwolnienie — jeśli wniosek, to z pamięcią o art. 108 UKSC.
- [ ] Terminy zarejestrowane od KONKRETNEJ daty doręczenia (R1).
- [ ] Kanał doręczenia dobrany do reżimu i adresata.

**Pułapki:**
- Wliczanie odsetek/kosztów do WPS (art. 20 KPC zakazuje) → zła opłata i forum.
- Opłata od pierwotnego WPS zamiast od WPS zaskarżenia (apelacja/zażalenie).
- Pominięcie capu 200 000 zł przy dużym WPS (przepłacenie).
- Mylenie zwolnienia od kosztów z brakiem ryzyka 98 KPC (art. 108 UKSC).
- Liczenie kosztów ponownie w strategii (rozjazd — case = jedyne źródło).
- Stawki „z pamięci" zamiast z LEX (R1 — rozporządzenia są nowelizowane).
- Termin liczony od daty wyroku zamiast od doręczenia z uzasadnieniem.

---

## Powiązania

- Subsumpcja i siła linii: [`subsumpcja-i-argumentacja.md`](subsumpcja-i-argumentacja.md)
- Struktury pism (sekcja kosztów/petitum): [`struktury-pism.md`](struktury-pism.md)
- Praca ze źródłami (prowenancja stawek): [`praca-ze-zrodlami.md`](praca-ze-zrodlami.md)
- Konsumenci: `../stages/case/learning/koszty-procesowe.md`, `../stages/case/learning/terminy-materialne.md`, `../stages/strategia/`, `../stages/redakcja/`
- Komponenty: `../components/case-group/danaco-koszty/`, `../components/case-group/danaco-terminy/`, `../components/case-group/danaco-forum/`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
