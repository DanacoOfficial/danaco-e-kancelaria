---
name: wzor-pisma-pelnego
description: >-
  Pełny wzorzec pisma procesowego według struktury sekcji A–G (oznaczenie sądu, strony, rodzaj pisma, petitum, uzasadnienie, dowody, podpis) na przykładzie sprawy modelowej o odszkodowanie kontraktowe z art. 471 KC. Każda sekcja zawiera blok wzoru, adnotację redakcyjną, powiązane bramki DanacoGate i typowe pułapki. Sekcja E opisuje most argumentacyjny P5 (USTALA-WSKAZUJE-POPIERA-KWALIFIKUJE-WNIOSEK) w wersji z etykietami i docelowej prozie. Całość zamyka audyt DanacoGate 0–9 przed eksportem pisma.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Referencja — Wzór pisma pełnego (A–G) z adnotacjami redakcyjnymi

> Warstwa wiedzy (references). PEŁNY szablon pisma procesowego A–G — wzorzec do naśladowania.
> Operacyjny odpowiednik (architektura): [`../stages/redakcja/learning/architektura-pisma-AG.md`](../stages/redakcja/learning/architektura-pisma-AG.md)
> Jakość językowa sekcji E: [`matryca-i-poziomy.md`](matryca-i-poziomy.md) · źródła i cytaty: [`praca-ze-zrodlami.md`](praca-ze-zrodlami.md)
> Skład/papeteria: [`szablony-i-papeteria.md`](szablony-i-papeteria.md) → szablon fizyczny [`../assets/szablon_pism.docx`](../assets/szablon_pism.docx)

---

## 0. Jak czytać ten wzór

To jest **wzorzec do naśladowania**, nie sztywny formularz. Każda sekcja A–G ma:

```
① BLOK WZORU       — przykładowa treść (sprawa modelowa: odszkodowanie kontraktowe, art. 471 KC)
② ADNOTACJA RED.   — co i dlaczego ma się w tej sekcji znaleźć (metodyka + podstawa prawna)
③ BRAMKI           — które bramki DanacoGate kontrolują tę sekcję
④ PUŁAPKI          — typowe błędy redakcyjne tej sekcji
```

**Kiedy A–G:** pisma nośne argumentacyjnie — pozew, odpowiedź na pozew, apelacja, skarga kasacyjna,
skarga do WSA/NSA, sprzeciw z rozbudowanym uzasadnieniem. Wybór ustalony w M1 (`brief.architektura =
„pełna A–G"`). Dla pism incydentalnych → [`wzor-pisma-krotkiego.md`](wzor-pisma-krotkiego.md) (A–D).

**Sprawa modelowa (przewija się przez cały wzór):** Powód (sprzedawca) wydał towar; pozwany (kupujący)
nie zapłacił i nie zwrócił rzeczy w terminie; powód dochodzi odszkodowania za zwłokę (art. 471 KC).

---

## 1. Mapa sekcji A–G

```
A: OZNACZENIE SĄDU / ORGANU / ADRESATA   (art. 126 § 1 pkt 1 KPC)
B: STRONY i ich oznaczenia               (art. 126 § 1 pkt 1, art. 187 § 1 KPC)
C: RODZAJ PISMA i sygnatura              (art. 126 § 1 pkt 2 KPC)
D: WNIOSKI / ŻĄDANIA — PETITUM           (art. 187 § 1 pkt 1, art. 321 § 1 KPC)
E: UZASADNIENIE — MOST ARGUMENTACYJNY P5 (art. 126 § 1 pkt 3, art. 368 § 1 pkt 2 KPC)
F: DOWODY i wnioski dowodowe             (art. 187 § 2 pkt 4, art. 232 KPC)
G: PODPIS i lista załączników            (art. 126 § 1 pkt 4, art. 128 KPC)
```

---

## 2. SEKCJA A — Oznaczenie sądu / organu / adresata

**① WZÓR**
```
                                                          Warszawa, dnia 15 marca 2025 r.

                                          Do
                                          Sądu Okręgowego w Warszawie
                                          XVI Wydział Gospodarczy
                                          ul. Czerniakowska 100, 00-454 Warszawa
```

**② ADNOTACJA REDAKCYJNA**
- Pełna, urzędowa nazwa sądu + właściwy wydział + adres. Wydział wynika z właściwości rzeczowej i
  miejscowej ustalonej na etapie `case` (reżim procesowy, właściwość — `proc_wlasciwosc_rzeczowa`).
- Przy organie administracji: pełna nazwa organu (np. „Do Samorządowego Kolegium Odwoławczego w…").
- Miejscowość i data — prawy górny róg. Data = dzień złożenia/nadania (sprzężona z bramką 1 — termin).
- Dane sądu pobierane z rejestru sądów (patrz [`rejestry-i-formuly.md`](rejestry-i-formuly.md)).

**③ BRAMKI:** 0 (reżim i dopuszczalność — właściwy sąd/wydział) · 1 (data a termin) · 7 (spójność grafu).

**④ PUŁAPKI:** zły wydział (np. cywilny zamiast gospodarczego) → niewłaściwość → koszt i zwłoka ·
brak adresu sądu · data niezgodna z terminem złożenia.

---

## 3. SEKCJA B — Strony i ich oznaczenia

**① WZÓR**
```
Powód:     ALFA Spółka z o.o. z siedzibą w Warszawie
           ul. Przemysłowa 5, 00-001 Warszawa, KRS 0000111111, NIP 5252000000
           reprezentowana przez: adw. Jan Kowalski (pełnomocnictwo — zał. nr 1)

Pozwany:   Jan Nowak, prowadzący działalność gospodarczą pod firmą „NOWAK-BUD Jan Nowak"
           ul. Rzemieślnicza 12, 00-002 Warszawa, NIP 7010000000
```

**② ADNOTACJA REDAKCYJNA**
- Pełne oznaczenie każdej strony: osoba fizyczna (imię, nazwisko, adres, PESEL — jeśli wymagany),
  przedsiębiorca (firma, adres, NIP), osoba prawna (nazwa, siedziba, KRS, NIP). Dane z `vault.case`
  (sekcja strony) ustalone na etapie `case` i zwalidowane (`role_waliduj`, `profil_waliduj`).
- Pełnomocnik + odesłanie do pełnomocnictwa jako załącznika (art. 89 KPC).
- W postępowaniach z wieloma stronami — wszystkie strony i interwenienci.

**③ BRAMKI:** 4 (formalia i zgodność z briefem) · 7 (spójność: strony = strony z grafu sprawy).

**④ PUŁAPKI:** brak PESEL/KRS gdy wymagany (art. 126 § 2 KPC) · niezgodność oznaczenia strony z osobą
faktycznie zobowiązaną (legitymacja procesowa) · pominięcie pełnomocnictwa w załącznikach.

---

## 4. SEKCJA C — Rodzaj pisma i sygnatura

**① WZÓR**
```
                                  POZEW O ZAPŁATĘ
                          (w postępowaniu gospodarczym)

                    Wartość przedmiotu sporu: 85 000,00 zł
```

**② ADNOTACJA REDAKCYJNA**
- Jednoznaczne nazwanie rodzaju pisma — wielkimi literami, wyśrodkowane. Przy środkach zaskarżenia:
  „APELACJA od wyroku Sądu Rejonowego w … z dnia …, sygn. …" (oznaczenie zaskarżonego orzeczenia).
- Sygnatura sprawy — jeśli sprawa już zawisła (pismo w toku postępowania). Pismo wszczynające
  sygnatury jeszcze nie ma (sąd nada).
- Wartość przedmiotu sporu (WPS) — obowiązkowa przy roszczeniach majątkowych (art. 19–26 KPC);
  determinuje właściwość rzeczową i opłatę. Obliczenie WPS → [`rejestry-i-formuly.md`](rejestry-i-formuly.md).

**③ BRAMKI:** 0 (dopuszczalność rodzaju pisma w reżimie) · 1 (przy zaskarżeniu — termin biegnie od
doręczenia orzeczenia) · 4 (formalia).

**④ PUŁAPKI:** zły rodzaj pisma do celu (np. „zażalenie" tam gdzie służy „apelacja") · brak WPS przy
roszczeniu majątkowym · przy zaskarżeniu — brak oznaczenia zaskarżonego orzeczenia.

---

## 5. SEKCJA D — Wnioski / żądania (PETITUM)

**① WZÓR**
```
W imieniu powoda, na podstawie udzielonego pełnomocnictwa, wnoszę o:

1.  zasądzenie od pozwanego Jana Nowaka na rzecz powoda ALFA Sp. z o.o. kwoty 85 000,00 zł
    (osiemdziesiąt pięć tysięcy złotych) wraz z odsetkami ustawowymi za opóźnienie w transakcjach
    handlowych od dnia 2 marca 2025 r. do dnia zapłaty;

2.  zasądzenie od pozwanego na rzecz powoda kosztów procesu, w tym kosztów zastępstwa procesowego
    według norm przepisanych (art. 98 KPC);

3.  rozpoznanie sprawy w postępowaniu gospodarczym.

Wnioski dowodowe — jak w sekcji F.
```

**② ADNOTACJA REDAKCYJNA**
- **Żądanie musi być dokładnie określone** (art. 187 § 1 pkt 1 KPC): kwota cyframi i słownie, podstawa
  i okres odsetek, oznaczenie zobowiązanego i uprawnionego. Sąd jest **związany granicami żądania**
  (art. 321 § 1 KPC) — żądanie nieprecyzyjne = ryzyko oddalenia lub braku rozpoznania części roszczenia.
- Struktura: żądanie główne → (ewentualne — jeśli aktywne) → koszty procesu → wnioski porządkowe.
- **Petitum ewentualne** (art. 191 KPC, z ostrożności procesowej) — TYLKO jeśli przewidziane w
  strategii i briefie. To figura procesowa, NIE hedging (patrz [`matryca-i-poziomy.md`](matryca-i-poziomy.md) §4.2).
- Petitum STANOWCZE — zakaz „wnoszę o ewentualne uwzględnienie", „być może zasadne".

> **Uwaga (SPEC).** W trybie bazowym etapu redakcji petitum ewentualne / argumentacja warunkowa / linie
> zapasowe są **wykluczone z przekazania do sad** — do SAD idzie linia wiodąca. Petitum ewentualne
> umieszcza się w piśmie dopiero gdy strategia tak przewiduje (decyzja M1/strategia).

**③ BRAMKI:** 4 (formalia petitum) · 7 (żądanie spójne z linią wiodącą i grafem) · 1 (odsetki — daty).

**④ PUŁAPKI:** kwota niejasna / bez podstawy odsetek · żądanie szersze niż dowiedzione (ryzyko oddalenia
w części) · pominięcie wniosku o koszty (art. 98 KPC) · hedging w petitum.

---

## 6. SEKCJA E — Uzasadnienie (MOST ARGUMENTACYJNY P5) — RDZEŃ PISMA

**① WZÓR** (jeden rozdział uzasadnienia ze śródtytułem argumentacyjnym)
```
I.  Pozwany nie wykonał zobowiązania w terminie — odpowiedzialność z art. 471 KC

[USTALA]   Strony łączyła umowa sprzedaży z 10.01.2025 (zał. nr 2), na mocy której pozwany zobowiązał
           się do zapłaty ceny 85 000 zł w terminie do 1.03.2025. Pozwany odebrał towar 12.01.2025
           (protokół zdawczo-odbiorczy, k. 14), lecz do dnia wniesienia pozwu nie zapłacił ceny
           (wezwanie do zapłaty z 5.03.2025 wraz z potwierdzeniem nadania — zał. nr 3, bez odpowiedzi).

[WSKAZUJE  Zgodnie z art. 471 KC: «Dłużnik obowiązany jest do naprawienia szkody wynikłej z niewykonania
 NORMĘ]    lub nienależytego wykonania zobowiązania, chyba że niewykonanie lub nienależyte wykonanie jest
           następstwem okoliczności, za które dłużnik odpowiedzialności nie ponosi».

[POPIERA   Jak wskazał Sąd Najwyższy w wyroku z 9 stycznia 2019 r., sygn. I CSK 33/18: «zwłoka dłużnika
 AUTORY-   w spełnieniu świadczenia pieniężnego rodzi odpowiedzialność odszkodowawczą niezależnie od
 TETEM]    stopnia jego winy» (uzasadnienie, pkt 12).

[KWALIFI-  Skoro pozwany odebrał towar i był zobowiązany do zapłaty w oznaczonym terminie, a mimo wezwania
 KUJE]     ceny nie uiścił, pozostaje w zwłoce w rozumieniu art. 476 KC. Wypełnione są zatem przesłanki
           odpowiedzialności kontraktowej z art. 471 KC: niewykonanie zobowiązania, szkoda (niezapłacona
           cena) i związek przyczynowy.

[ANTYCY-   Pozwany może podnosić, że opóźnienie wynikło z okoliczności od niego niezależnych. Twierdzenie
 PACJA]    to byłoby bezzasadne — ciężar wykazania okoliczności egzoneracyjnej spoczywa na dłużniku
           (art. 471 in fine KC, art. 6 KC), a pozwany żadnej takiej okoliczności nie wykazał ani nie
           zgłosił w odpowiedzi na wezwanie.

[WNIOSEK]  Żądanie zapłaty jest zatem uzasadnione co do zasady i co do wysokości.
```

**② ADNOTACJA REDAKCYJNA**
- Uzasadnienie dzieli się na **rozdziały ze śródtytułami argumentacyjnymi** — śródtytuł STAWIA TEZĘ,
  nie opisuje tematu (nie „Stan faktyczny", lecz „Pozwany nie wykonał zobowiązania w terminie").
- Każdy akapit budowany jest **mostem P5** (pełna metodyka: [`matryca-i-poziomy.md`](matryca-i-poziomy.md) §3):
  ```
  USTALA   → fakt + pinpoint dowodowy (k. … / zał. nr …)
  WSKAZUJE → norma verbatim z bazy LEX (« » — brzmienie 1:1)
  POPIERA  → orzeczenie + sygnatura + data + ratio verbatim + pinpoint (uzas. pkt …)
  KWALIF.  → subsumpcja faktu pod normę popartą autorytetem
  WNIOSEK  → skutek prawny stanowczo (bez hedgingu)
  ```
- **Dwa człony normatywne** (P5): WSKAZUJE NORMĘ + POPIERA AUTORYTETEM — oba obowiązkowe, oba
  sprzężone z bramką 8. Brak jednego = bramka 6 FAIL (warstwa językowa).
- **R3 PINPOINT-ADWERSARYJNY:** każdy cytat autorytetu i twierdzenie sądu w formacie
  `[podmiot] orzekł/wskazał: «verbatim» — sygn./str./akapit`. Cytat MUSI pochodzić z wywołania bazy LEX
  (prowenancja — [`praca-ze-zrodlami.md`](praca-ze-zrodlami.md)).
- **Poziom językowy: ELITARNY** (cel bezwzględny), min. EKSPERT. ZERO hedingu (rejestr zakazanych
  zwrotów — [`matryca-i-poziomy.md`](matryca-i-poziomy.md) §4).
- **Antycypacja kontrargumentu** podnosi akapit do poziomu ELITARNY — odpiera przewidywalny zarzut
  przeciwnika z góry (tu: rozkład ciężaru dowodu egzoneracji).

**③ BRAMKI:** 2 (każda teza → dowód → pinpoint) · 3 (prowenancja — każdy cytat = wywołanie bazy) ·
6 (warstwa językowa + most) · 7 (spójność grafu) · 8 (wierność cytatu 1:1).

**④ PUŁAPKI:**
```
✗ śródtytuł opisowy zamiast argumentacyjnego
✗ norma sparafrazowana zamiast verbatim (bramka 8 FAIL)
✗ orzeczenie bez sygnatury („zgodnie z orzecznictwem SN") → autorytet pusty
✗ ratio sparafrazowane zamiast cytowane verbatim
✗ twierdzenie o fakcie bez pinpointu (k. …) → bramka 2 FAIL
✗ hedging („wydaje się", „prawdopodobnie") → bramka 6 FAIL
✗ brak członu POPIERA przy tezie spornej → most niepełny → bramka 6 FAIL
✗ monolit „NORMA→FAKT→SUBSUMPCJA→WNIOSEK" zamiast dwóch członów P5
```

### 6.1 Od legendy funkcji do prozy gotowej — jak naprawdę wygląda sekcja E w piśmie

**Uwaga kluczowa.** Blok wzoru ① powyżej rozpisuje akapit z **etykietami funkcji** w nawiasach
kwadratowych (`[USTALA]`, `[WSKAZUJE NORMĘ]`…). To jest **legenda dydaktyczna** — pokazuje, którą
funkcję P5 pełni które zdanie. W **gotowym piśmie etykiety ZNIKAJĄ**: zostaje ciągła, płynna proza.
Mylenie legendy z docelowym kształtem pisma to częsty błąd — sąd nie czyta pisma z nawiasami
funkcyjnymi. Poniżej **ten sam akapit** w formie finalnej, jaka trafia do PDF operatora:

> **I. Pozwany nie wykonał zobowiązania w terminie — odpowiedzialność z art. 471 KC**
>
> Strony łączyła umowa sprzedaży z dnia 10 stycznia 2025 r. (zał. nr 2), na mocy której pozwany
> zobowiązał się do zapłaty ceny w kwocie 85 000 zł w terminie do dnia 1 marca 2025 r. Pozwany odebrał
> towar w dniu 12 stycznia 2025 r., co potwierdza protokół zdawczo-odbiorczy (k. 14), do dnia wniesienia
> pozwu ceny jednak nie uiścił, mimo skierowanego do niego wezwania do zapłaty z dnia 5 marca 2025 r.,
> które pozostało bez odpowiedzi (zał. nr 3). Zgodnie z art. 471 k.c. dłużnik obowiązany jest do
> naprawienia szkody wynikłej z niewykonania lub nienależytego wykonania zobowiązania, chyba że
> niewykonanie jest następstwem okoliczności, za które odpowiedzialności nie ponosi. Jak wskazał Sąd
> Najwyższy w wyroku z dnia 9 stycznia 2019 r., sygn. I CSK 33/18, „zwłoka dłużnika w spełnieniu
> świadczenia pieniężnego rodzi odpowiedzialność odszkodowawczą niezależnie od stopnia jego winy"
> (uzasadnienie, pkt 12). Skoro zatem pozwany odebrał towar i był zobowiązany do zapłaty w oznaczonym
> terminie, a mimo wezwania świadczenia nie spełnił, pozostaje w zwłoce w rozumieniu art. 476 k.c.;
> wypełnione zostały tym samym przesłanki odpowiedzialności kontraktowej z art. 471 k.c.: niewykonanie
> zobowiązania, szkoda odpowiadająca niezapłaconej cenie oraz związek przyczynowy między nimi. Bez
> wpływu na tę ocenę pozostaje ewentualne twierdzenie pozwanego, jakoby opóźnienie wynikło z
> okoliczności od niego niezależnych; ciężar wykazania okoliczności zwalniającej spoczywa bowiem na
> dłużniku (art. 471 in fine k.c. w zw. z art. 6 k.c.), a pozwany żadnej takiej okoliczności nie
> wykazał ani nie zgłosił w odpowiedzi na wezwanie. Żądanie zapłaty jest zatem uzasadnione co do zasady
> i co do wysokości.

**Co się zmieniło między legendą a prozą.** Treść prawna jest identyczna — zniknęły wyłącznie etykiety,
a zdania zostały **spięte spójnikami logiki** („jednak", „zgodnie z", „skoro zatem", „tym samym", „bez
wpływu… bowiem"), tak że akapit czyta się jako jeden ciągły wywód. To jest **finalny produkt redakcji**:
most P5 jest w pełni obecny (USTALA → WSKAZUJE → POPIERA → KWALIFIKUJE → antycypacja → WNIOSKUJE), ale
**niewidoczny jako struktura** — widoczny jest tylko płynny, stanowczy język pisma procesowego. Pełna
metodyka tej przebudowy: [`matryca-i-poziomy.md`](matryca-i-poziomy.md) §2.4 (PRZED/PO).

> **Reguła składu (M5).** Do PDF operatora trafia **wyłącznie forma prozą** (jak wyżej), nigdy forma z
> nawiasami funkcyjnymi. Etykiety `[USTALA]/[WSKAZUJE]` są narzędziem pracy agenta redakcji i `danaco-styl`
> — element wewnętrznej maszynerii, którego pismo procesowe nie nosi (czystość brandowa —
> [`szablony-i-papeteria.md`](szablony-i-papeteria.md)).

---

## 7. SEKCJA F — Dowody i wnioski dowodowe

**① WZÓR**
```
Wnoszę o przeprowadzenie dowodu z:

1.  dokumentu — umowy sprzedaży z 10.01.2025 (zał. nr 2) — na okoliczność treści zobowiązania
    pozwanego i terminu zapłaty;
2.  dokumentu — protokołu zdawczo-odbiorczego z 12.01.2025 (zał. nr 4) — na okoliczność wydania
    i odbioru towaru przez pozwanego;
3.  dokumentu — wezwania do zapłaty z 5.03.2025 z potwierdzeniem nadania (zał. nr 3) — na okoliczność
    wezwania pozwanego i jego bezskuteczności;
4.  zeznań świadka Anny Wiśniewskiej, ul. … — na okoliczność przebiegu odbioru towaru.
```

**② ADNOTACJA REDAKCYJNA**
- Każdy wniosek dowodowy: **środek dowodowy + teza dowodowa** (na jaką okoliczność — art. 235¹ KPC,
  art. 187 § 2 pkt 4 KPC). Teza dowodowa musi odpowiadać twierdzeniu z uzasadnienia (sekcja E).
- Dowody z dokumentów — oznaczone jako załączniki (zał. nr …) i kartą akt (k. …) jeśli już w aktach.
- **Sprzężenie z sekcją E (bramka 2):** każda teza faktyczna z uzasadnienia musi mieć tu odpowiadający
  dowód. Teza bez dowodu = bramka 2 FAIL (pokrycie dowodowe).
- Ciężar dowodu (art. 6 KC, art. 232 KPC) — strona dowodzi faktów, z których wywodzi skutki prawne.

**③ BRAMKI:** 2 (pokrycie: teza ↔ dowód ↔ pinpoint) · 7 (dowody spójne z grafem faktów-dowodów z `akta`).

**④ PUŁAPKI:** wniosek dowodowy bez tezy dowodowej · teza w uzasadnieniu bez dowodu w F · dowód spóźniony
bez uzasadnienia (prekluzja dowodowa, zwł. w postępowaniu gospodarczym — art. 458⁵ KPC).

---

## 8. SEKCJA G — Podpis i lista załączników

**① WZÓR**
```
                                                          adw. Jan Kowalski
                                                     (podpis / podpis kwalifikowany)

Załączniki:
1.  pełnomocnictwo wraz z dowodem uiszczenia opłaty skarbowej;
2.  umowa sprzedaży z 10.01.2025;
3.  wezwanie do zapłaty z 5.03.2025 z potwierdzeniem nadania;
4.  protokół zdawczo-odbiorczy z 12.01.2025;
5.  dowód uiszczenia opłaty sądowej od pozwu;
6.  odpis pozwu wraz z załącznikami dla strony pozwanej.
```

**② ADNOTACJA REDAKCYJNA**
- Podpis: odręczny (pismo papierowe) albo kwalifikowany podpis elektroniczny (e-składanie, ePUAP/
  e-Doręczenia) — art. 126 § 1 pkt 4 KPC, art. 126 § 5 KPC.
- **Lista załączników** (art. 128 KPC) — wszystkie dokumenty powołane w piśmie + **odpisy dla stron**
  przeciwnych (po jednym komplecie na każdą stronę).
- **Dowód uiszczenia opłaty sądowej** — bez opłaty pismo podlega zwrotowi/wezwaniu (art. 130 KPC).
  Obliczenie opłaty → [`rejestry-i-formuly.md`](rejestry-i-formuly.md).
- Opłata skarbowa od pełnomocnictwa (17 zł) — dowód uiszczenia.

**③ BRAMKI:** 1 (termin doręczenia — KRYTYCZNA, jeśli pismo idzie kanałem doręczeń) · 4 (formalia:
podpis, odpisy, opłata).

**④ PUŁAPKI:** brak podpisu (brak formalny — art. 130 KPC) · brak odpisów dla stron · brak dowodu opłaty
sądowej · pominięcie załącznika powołanego w treści.

---

## 9. Audyt procesowy pisma A–G (DanacoGate 0–9 — przed eksportem)

```
0 → reżim i dopuszczalność pisma (KRYTYCZNA)          — sekcje A, C
1 → wszystkie terminy (ostateczna + doręczenie)        — sekcje A, C, G
2 → pokrycie dowodowe (każda teza → dowód → pinpoint)  — sekcje E ↔ F
3 → prowenancja (każdy cytat = wywołanie bazy)         — sekcja E
4 → formalia i zgodność z briefem                      — sekcje A–G
5 → zarzuty zaskarżeniowe [POMINIĘTA jeśli nie środek zaskarżenia]
6 → warstwa językowa + most argumentacyjny             — sekcja E
7 → spójność grafu sprawy                              — wszystkie sekcje
8 → wierność cytatu (pomiar końcowy)                   — sekcja E
9 → synteza: DOPUSZCZONE / DO POPRAWY / ZABLOKOWANE

DOPUSZCZONE → KANAŁ 1 (PDF papier operatora) + KANAŁ 2 (vault/index/log)
DO POPRAWY  → orchestrator wskazuje sekcję do korekty + konkretne zmiany
ZABLOKOWANE → STOP, error do danaco-log, brak eksportu PDF (czystość brandowa)
```

---

## 10. Powiązania

- [`../stages/redakcja/learning/architektura-pisma-AG.md`](../stages/redakcja/learning/architektura-pisma-AG.md) — operacyjna architektura A–G (M5)
- [`wzor-pisma-krotkiego.md`](wzor-pisma-krotkiego.md) — wersja skrócona A–D (pisma incydentalne)
- [`matryca-i-poziomy.md`](matryca-i-poziomy.md) — most P5, poziomy jakości, eliminacja hedgingu (sekcja E)
- [`praca-ze-zrodlami.md`](praca-ze-zrodlami.md) — prowenancja i wierność cytatu (bramki 3, 8)
- [`subsumpcja-i-argumentacja.md`](subsumpcja-i-argumentacja.md) — kotwica 5-elementowa pod sekcją E
- [`szablony-i-papeteria.md`](szablony-i-papeteria.md) — skład i czystość brandowa (PDF operatora)
- [`rejestry-i-formuly.md`](rejestry-i-formuly.md) — WPS, opłaty, terminy (sekcje C, G)
- [`../assets/szablon_pism.docx`](../assets/szablon_pism.docx) — fizyczny szablon DOCX (forma A–G)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
