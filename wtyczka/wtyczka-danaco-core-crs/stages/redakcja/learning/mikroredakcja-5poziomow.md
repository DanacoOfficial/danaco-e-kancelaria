---
name: mikroredakcja-5poziomow
description: >-
  Dokument edukacyjny (learning 5) etapu redakcja: pięć poziomów jakości tekstu od surowego do elitarnego (surowy, bazowy, standard, ekspert, elitarny) z pięciopunktową diagnozą poziomu i rejestrem eliminacji hedgingu. Pokazuje na jednym akapicie drabinę przejścia między poziomami oraz worked example transformacji fragmentu vault w akapit elitarny z pinpointem i antycypacją kontrargumentu. Docelowy poziom redakcji to zawsze elitarny; poniżej eksperta pismo wraca do poprawy. Wspiera moduł M2.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ⑤ — Mikroredakcja: 5 poziomów jakości (surowy → elitarny)

> Dokument edukacyjny — M2. Moduł: [`../modules/danaco-mod-jezyk.md`](../modules/danaco-mod-jezyk.md)

## 1. Pięć poziomów — matryca

```
SUROWY:    treść merytoryczna bez formy (notatka agenta) — nieużywalna procesowo
BAZOWY:    poprawna gramatyka + kompletne zdania + spójniki
STANDARD:  spójna argumentacja + właściwy rejestr prawniczy
EKSPERT:   precyzja terminologiczna + zbudowany most argumentacyjny
ELITARNY:  płynność + siła przekonania + zero hedgingu + cytaty verbatim z pinpointem
```

**CEL: zawsze ELITARNY.** `DO POPRAWY` jeśli poniżej **EKSPERT**.

## 2. Jak diagnozować poziom — 5 pytań

```
1. Czy jest most argumentacyjny (WSKAZUJE NORMĘ + POPIERA AUTORYTETEM)?
2. Czy każde twierdzenie o fakcie ma pinpoint dowodowy (k. …)?
3. Czy każde orzeczenie ma sygnaturę i datę?
4. Czy tekst jest wolny od sformułowań osłabiających (hedging)?
5. Czy tekst antycypuje kontrargument?
```

```
0/5 → SUROWY      1–2/5 → BAZOWY     3/5 → STANDARD
4/5 → EKSPERT     5/5 → ELITARNY
```

> **Różnica STANDARD ↔ EKSPERT (najczęstsza pomyłka).** STANDARD to poprawny rejestr prawniczy bez
> *zbudowanego mostu* — brzmi prawniczo, ale nie wskazuje normy z autorytetem. EKSPERT ma most.
> Poprawność gramatyczna ≠ EKSPERT; o poziomie decyduje **obecność mostu**, nie elegancja zdania.

## 3. Najczęstsze objawy poziomu 2–3 (do korekty)

```
"Sąd Rejonowy podzielił stanowisko powoda"   → brak wykazania DLACZEGO sąd to uczynił
"Powód poniósł szkodę"                         → brak dowodu i pinpointu
"Zgodnie z orzecznictwem SN..."                → bez sygnatury = poziom 2 (autorytet pusty)
"Wydaje się, że..."                            → hedging → usuń, zastąp ustaleniem
"Sąd winien stwierdzić, że..."                 → "istnieją podstawy do stwierdzenia, że..."
```

## 4. Rejestr eliminacji hedgingu

| Hedging | Zamiana |
|---|---|
| „wydaje się" | „jest" / „wynika" |
| „można twierdzić" | „[podmiot] twierdzi" |
| „być może" | usunąć lub przeformułować jako pewność (albo usunąć tezę) |
| „należy wskazać" | usunąć prefiks, podać treść |
| „warto zauważyć" | usunąć prefiks, podać treść |

## 5. Korekta iteracyjna — jak pracuje narzędzie

```
danaco-tool-styl-waliduj(tekst) → poziom per akapit + lista hedgingu + brakujące elementy mostu
danaco-tool-styl-most(akapit)   → PASS/FAIL: czy akapit ma WSKAZUJE NORMĘ i POPIERA AUTORYTETEM
PĘTLA: poprawka jednego poziomu → ponowna walidacja → aż ELITARNY (min. EKSPERT)
```

## 6. Wzorzec przejścia STANDARD → ELITARNY

```
STANDARD:  "Pozwany nie wykonał umowy, za co odpowiada odszkodowawczo zgodnie z prawem."
           (rejestr ok, ale: brak normy, brak pinpointu, brak autorytetu — 1/5)

ELITARNY:  "Pozwany nie wydał rzeczy w terminie do 1.03.2025 (protokół, k. 14). Zgodnie z art. 471
           KC «dłużnik obowiązany jest do naprawienia szkody…». Jak wskazał SN (I CSK 33/18): «zwłoka
           rodzi odpowiedzialność…» (pkt 12). Pozwany odpowiada zatem za szkodę." (5/5)
```

## 7. TEN SAM akapit na pięciu poziomach — pełna drabina surowy → elitarny

Sekcja 6 pokazała skok STANDARD → ELITARNY. Poniżej **ta sama myśl prawnicza** przeprowadzona przez
**wszystkie pięć poziomów** — to docelowe ćwiczenie warsztatowe redaktora. Cel: zobaczyć, że poziom
nie zależy od *długości* zdania ani jego elegancji, lecz od **gęstości funkcji procesowej** — ile
ogniw mostu zdanie domyka, ile pinpointów niesie, ile hedgingu eliminuje, czy antycypuje
kontrargument. Materiał wyjściowy jest stały: pozwany pozostaje w zwłoce z wydaniem rzeczy, co rodzi
odpowiedzialność odszkodowawczą z art. 471 k.c.

**① SUROWY** *(notatka agenta — nieużywalna procesowo, 0/5):*
> Pozwany nie oddał maszyny na czas, więc musi zapłacić odszkodowanie.

**② BAZOWY** *(poprawna gramatyka, kompletne zdanie — ale bez rejestru i mostu, 1/5):*
> Pozwany nie wydał maszyny w terminie, w związku z czym jest zobowiązany do zapłaty odszkodowania.

**③ STANDARD** *(rejestr prawniczy, ogólna podstawa — bez zbudowanego mostu, 3/5):*
> Pozwany nie spełnił świadczenia polegającego na wydaniu rzeczy w terminie umownym, co — zgodnie
> z przepisami o odpowiedzialności kontraktowej — uzasadnia roszczenie odszkodowawcze.

**④ EKSPERT** *(zbudowany most: norma + fakt + dowód + subsumpcja, 4/5):*
> Pozwany nie wydał maszyny w terminie umownym oznaczonym na dzień 1 marca 2025 r. (protokół
> zdawczo-odbiorczy, k. 14). Zgodnie z art. 471 k.c. dłużnik obowiązany jest do naprawienia szkody
> wynikłej z nienależytego wykonania zobowiązania. Skoro pozwany pozostawał w zwłoce z wydaniem
> rzeczy, odpowiada za wynikłą stąd szkodę, a roszczenie odszkodowawcze jest uzasadnione co do zasady.

**⑤ ELITARNY — ZALECANY** *(most + autorytet verbatim + antycypacja + wniosek stanowczy, 5/5):*
> Pozwany nie wydał powodowi maszyny w terminie umownym oznaczonym na dzień 1 marca 2025 r., mimo
> wiążącego charakteru tego terminu (umowa § 4, k. 5; protokół zdawczo-odbiorczy, k. 14). Zgodnie
> z art. 471 k.c. dłużnik obowiązany jest do naprawienia szkody wynikłej z niewykonania lub
> nienależytego wykonania zobowiązania, chyba że jest ono następstwem okoliczności, za które dłużnik
> nie ponosi odpowiedzialności. Jak wskazał Sąd Najwyższy w wyroku z dnia 9 stycznia 2019 r., sygn.
> I CSK 33/18, zwłoka dłużnika rodzi odpowiedzialność odszkodowawczą, przy czym ciężar wykazania
> okoliczności egzoneracyjnych spoczywa na dłużniku (uzasadnienie, pkt 12). Skoro pozwany nie wydał
> rzeczy w umówionym terminie i nie wykazał żadnej okoliczności zwalniającej go z odpowiedzialności,
> spełnione zostały przesłanki z art. 471 k.c. Samo zaprzeczenie winie nie może odnieść skutku,
> albowiem przepis ten ustanawia domniemanie odpowiedzialności dłużnika. Roszczenie odszkodowawcze
> jest zatem uzasadnione co do zasady i co do wysokości.

> **Co przyrasta między poziomami (oś diagnozy):** ② dodaje poprawną składnię; ③ dodaje rejestr;
> ④ dodaje **most** (norma + pinpoint + subsumpcja) — i to jest próg używalności procesowej;
> ⑤ dodaje **autorytet verbatim, antycypację kontrargumentu i stanowczy wniosek**. Granica
> akceptowalności biegnie między ③ a ④: poniżej EKSPERT pismo wraca `DO POPRAWY`. Elegancja zdania
> nie podnosi poziomu — podnosi go **funkcja**.

### WORKED EXAMPLE — fragment vault generyczny → poziom ELITARNY

**PRZED (fragment vault, postać surowa — tak wygląda materiał wejściowy redakcji):**

```
teza_L1: "sąd I inst. źle ocenił dowody — pominął dokument przewozowy"
fakt: ustalenie o terminie wydania oparte tylko na zeznaniu świadka X
dowod_pominiety: dokument przewozowy z [data], k. 41
norma: art. 233 § 1 KPC (granice swobodnej oceny dowodów)
skutek: ocena dowolna → wpływ na rozstrzygnięcie (od terminu zależy kara umowna)
```

**PO (akapit zarzutu, poziom ELITARNY — z wykazaniem wpływu uchybienia):**

> Sąd I instancji oparł ustalenie o terminie wydania rzeczy wyłącznie na zeznaniach świadka X,
> pomijając ich sprzeczność z treścią dokumentu przewozowego z dnia [data] (k. 41 akt). Ocena
> dowodów dokonana z pominięciem części materiału, bez wskazania, dlaczego dowodowi z dokumentu
> odmówiono wiarygodności, wykracza poza granice swobodnej oceny zakreślone w art. 233 § 1 k.p.c.
> i przybiera postać oceny dowolnej. Nie zmienia tej oceny okoliczność, że świadek X był obecny przy
> wydaniu rzeczy: bezpośredniość spostrzeżenia nie zwalnia sądu z obowiązku skonfrontowania zeznania
> z pozostałym materiałem, a w razie sprzeczności — z obowiązku jej rozstrzygnięcia w uzasadnieniu.
> Uchybienie to mogło mieć istotny wpływ na treść rozstrzygnięcia, albowiem od terminu wydania rzeczy
> zależała ocena zasadności roszczenia o karę umowną.

**Adnotacja:** surowa teza „źle ocenił dowody" (poziom ① — niedopuszczalna jako zarzut) została
przebudowana w pełny zarzut procesowy: fakt z pinpointem (k. 41), subsumpcja pod art. 233 § 1 k.p.c.,
**antycypacja kontrargumentu** („świadek był obecny") i — element konieczny przy zarzucie procesowym
— **wykazanie wpływu uchybienia na rozstrzygnięcie**. Brak tego ostatniego ogniwa degraduje zarzut
do poziomu ③ i naraża na oddalenie mimo trafności co do meritum.

## 8. Powiązania

[`most-argumentacyjny.md`](most-argumentacyjny.md) (5 funkcji zdania) · [`redakcja-overview.md`](redakcja-overview.md) (kontrprzykład) · [`../modules/danaco-mod-jezyk.md`](../modules/danaco-mod-jezyk.md) (M2)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
