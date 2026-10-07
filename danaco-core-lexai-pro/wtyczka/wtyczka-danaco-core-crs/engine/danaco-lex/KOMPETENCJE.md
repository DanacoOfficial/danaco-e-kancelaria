---
name: danaco-lex-kompetencje
description: >-
  Dokument granic i gwarancji bazy Danaco LEX — czym baza jest, a czym nie jest.
  Opisuje kompetencję podstawową (przełożenie faktu na normę z dowodliwego
  źródła) i cztery gwarancje: źródła, prowenancji (bramka 3), wierności (bramka
  8), jawności braku. Wskazuje granice — nie ocenia merytorycznie, nie jest
  kompletna (99,4%), nie aktualizuje się sama, nie zastępuje prawnika. Opisuje
  pokrycie prawne wg rygoru sprawy i rolę rdzenia antyhalucynacyjnego.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Danaco LEX — dokumentacja kompetencyjna

Czym Danaco LEX jest, a czym nie jest; co gwarantuje, a czego nie obiecuje; gdzie kończy się jego rola, a zaczyna ocena prowadzącego. To dokument **granic i zobowiązań** — odpowiada na pytanie nie „jak baza działa" (to `ARCHITEKTURA.md`), lecz **„czemu można jej zaufać i w czym"**. Adresat: prowadzący sprawę, audytor jakości, recenzent merytoryczny, decydent.

Danaco LEX to **autorytet prawnoźródłowy** ekosystemu Danaco Core CRS: jedna, samodzielna, lokalna baza prawa polskiego, przez którą — i wyłącznie przez którą — prawo wchodzi do rozumowania systemu. Nie jest wyszukiwarką „do przeglądania", lecz **warstwą kontrolowaną**: każde sięgnięcie po przepis, sygnaturę czy pogląd doktryny przechodzi przez nawigator i zostawia ślad. Ta kontrola jest sensem istnienia bazy.

---

## 1. Kompetencja podstawowa — przełożenie faktu na obowiązującą normę z dowodliwego źródła

Danaco LEX odpowiada na jedno fundamentalne zadanie prawnicze: **do ustalonego stanu faktycznego przyłożyć obowiązujący stan prawny** — właściwy przepis w aktualnym brzmieniu, orzecznictwo nadające mu rzeczywistą treść i doktrynę, która je porządkuje — i zrobić to tak, by **każdy element dało się wskazać palcem w realnym źródle**.

To kompetencja węższa i twardsza niż „znajomość prawa". Baza nie „wie" prawa — baza je **przechowuje i zwraca z prowenancją**. Różnica jest zasadnicza: model językowy potrafi przytoczyć przepis z pamięci, ale nie potrafi zagwarantować, że brzmienie jest aktualne, a sygnatura realna. Danaco LEX tę gwarancję daje, bo zwraca wyłącznie to, co w niej zapisano, i znaczy każde zwrócenie śladem.

---

## 2. Cztery gwarancje twarde

Kompetencje bazy sprowadzają się do czterech zobowiązań, z których każde jest egzekwowane mechanicznie, nie deklaratywnie:

**Gwarancja źródła.** Każdy zwrócony przepis, każda sygnatura, każdy komentarz pochodzi z konkretnego pliku korpusu — rekord nosi ścieżkę źródłową i, gdy dostępny, skrót treści. Nic nie powstaje „z pamięci".

**Gwarancja prowenancji.** Każde wywołanie nawigatora zostawia wpis w rejestrze (LEX_TRACE): co, kiedy, którą warstwą, z jakich źródeł. Cytat prawny bez poprzedzającego wpisu jest wykrywany i **blokowany w bramce 3**. Nie da się obejść tej drogi — prowenancja jest wpięta w sam interfejs, nie dołożona obok.

**Gwarancja wierności.** Powołanie orzeczenia mierzy się względem jego rzeczywistej tezy (`lex_wiernosc_cytatu`, **bramka 8**): zgodność wierna (≥ 0,5), słaba (0,3–0,5) lub naciągana (< 0,3). Orzeczenie wolno powołać tylko na to, co rzeczywiście zawiera — a baza to mierzy.

**Gwarancja jawności braku.** Gdy baza nie zawiera komentarza do przepisu (albo aktu, albo orzeczenia), **odnotowuje to wprost**, zamiast uzupełniać z domysłu. Brak źródła jest informacją podaną prowadzącemu, nie luką zaklejoną prawdopodobnym zdaniem.

---

## 3. Zakres treściowy — co baza obejmuje

Stan liczony na żywo (`lex_stan`): **56 aktów · 18 058 jednostek redakcyjnych · 4 300 orzeczeń · 3 618 powiązań orzeczenie→przepis · 768 komentarzy doktrynalnych · 62 linie orzecznicze · 23 188 wektorów pojęciowych**. Pokrycie powiązań ≈ 99,4%.

**Przepisy** obejmują rdzeń polskiego porządku — kodeksy postępowań i kodeksy materialne (KPC, KC, KPK, KK, KPA, KKW, KKS, KW, KSH, KRO, KP), procedurę administracyjną i sądowoadministracyjną (PPSA, OP, UPEA), prawo ustrojowe (Prawo o ustroju sądów powszechnych i administracyjnych, Prawo o prokuraturze, o adwokaturze, o radcach prawnych, o komornikach), regulaminy urzędowania, oraz akty szczegółowe z prawa gospodarczego, bankowego, energetycznego, ubezpieczeń społecznych, pomocy społecznej i ochrony danych. Konstytucja RP jest w bazie.

**Orzecznictwo** koncentruje się na Sądzie Najwyższym (2 460) i sądach apelacyjnych (1 839), w dziedzinach cywilnej (1 903) i karnej (1 728), z istotnym udziałem ubezpieczeń społecznych, prawa pracy i spraw dyscyplinarnych. **Komentarze** opierają się na trzech wielkich opracowaniach (Świecki — KPK, Przybysz — KPA, Piaskowska — KPC) wzbogaconych fragmentami doktryny.

---

## 4. Granice kompetencji — czego baza nie robi

Uczciwość kompetencyjna wymaga wskazania granic równie wyraźnie, jak gwarancji:

**Baza nie ocenia merytorycznie.** Wierność cytatu jest miarą podobieństwa treściowego, nie trafności prawniczej. Sygnał „naciągany" mówi, że teza pisma odbiega od tezy orzeczenia — ale to **prowadzący rozstrzyga**, czy powołanie jest mimo to uprawnione (np. przez analogię), czy błędne. Baza wyprzedza ocenę, nie zastępuje jej.

**Baza nie jest kompletna.** Pokrycie 99,4% oznacza 23 powiązania osierocone i dziewięć aktów spoza bazy (wykaz: `GAPY_LEX.md`). Gdy sprawa dotyka aktu nieobecnego, baza to ujawni (`pokaz_artykul` zwróci `None`), a powołania pozostaną widoczne jako brakujące — system tego nie ukrywa, ale i nie uzupełni z pamięci.

**Baza nie aktualizuje się sama.** Stan prawny jest taki, jak korpus, z którego bazę zbudowano. Zmiana ustawy wymaga dołożenia tekstu jednolitego i odbudowy (procedura: `GAPY_LEX.md`, `INSTRUKCJA.md`). Baza nie „dowie się" o nowelizacji bez aktualizacji korpusu. **Ważne rozróżnienie:** to jest granica na poziomie CAŁEGO KORPUSU (monitoruje `lex_aktualnosc`/`AKTUALNOSC.md`) — baza NIE prowadzi osobnej ewidencji dat wejścia w życie/uchylenia PER ARTYKUŁ (tabela `artykuly` nie ma takich kolumn, zob. `SCHEMAT.md`). Jeśli jakiś komponent (np. `danaco-lex`, `danaco-sentinel`) opisuje kontrolę „per norma na dzień zdarzenia" (R1 sentinel-temporalny) — ta baza nie dostarcza dla niej danych; zob. ostrzeżenie w `README.md`.

**Baza nie zastępuje prawnika.** Jest narzędziem precyzji i dowodliwości w rękach prowadzącego — porządkuje materiał, pilnuje źródeł, mierzy wierność. Decyzja, strategia i odpowiedzialność pozostają po stronie człowieka.

---

## 5. Trzy warstwy jako trzy kompetencje dostępu

Baza dociera do normy trzema drogami, każda dla innej sytuacji poznawczej prowadzącego:

- **dokładna** — gdy znamy klucz albo frazę; precyzja i odczyt po numerze (kompetencja: *wiem, czego szukam*);
- **morfologiczna** — gdy znamy słowo, ale w innej odmianie; recall fleksyjny (kompetencja: *wiem jak nazwać, mimo gramatyki*);
- **pojęciowa** — gdy znamy sytuację, ale nie terminologię; dotarcie po sensie (kompetencja: *umiem opisać, nie umiem nazwać*).

Razem przeprowadzają prowadzącego od opisu stanu faktycznego do trafnej podstawy prawnej — także wtedy, gdy zaczyna od potocznego opisu zdarzenia, a nie od artykułu. Szczegóły taktyki: `WYSZUKIWANIE.md`.

---

## 6. Rola w systemie — rdzeń antyhalucynacyjny

W architekturze Danaco Core CRS baza jest **rdzeniem antyhalucynacyjnym**. Komponent DanacoLex (etap analizy „praca z prawem") uruchamiany jest **zawsze przed sformułowaniem jakiegokolwiek stanowiska prawnego** i zasila dwie bramki audytu:

- **bramka 3** weryfikuje, że za każdym cytatem stoi realne wywołanie nawigatora (prowenancja);
- **bramka 8** weryfikuje, że powołane orzeczenie rzeczywiście niesie tezę, którą mu przypisano (wierność).

System wymusza też **minimalne pokrycie prawne zależne od rygoru** sprawy — im wyższy rygor, tym więcej brzmień przepisów, orzeczeń, linii i komentarzy musi stać za pismem:

| Wywołanie | liberalny | standardowy | ścieżka kasacyjna |
|---|---|---|---|
| brzmienia przepisów (`lex_artykul`) | ≥ 3 | ≥ 5 | ≥ 10 |
| orzeczenia powołujące (`lex_wzmocnij`) | ≥ 5 | ≥ 10 | ≥ 20 |
| linie orzecznicze | ≥ 1 | ≥ 3 | ≥ 5 |
| komentarze doktrynalne (`lex_komentarz`) | ≥ 0 | ≥ 2 | ≥ 4 |

Ustalenia komponentu utrwalają się jako **dane ewidencyjne i poznawcze** w rejestrze stanu sprawy (`.danaco-index`), a fakt wykonania pracy z prawem dopisuje się jako czynność do dziennika (`.danaco-log`) — dzięki czemu droga od faktu do normy jest później odtwarzalna.

---

## 7. Czego prowadzący ma prawo oczekiwać — i czego nie

**Ma prawo oczekiwać**, że żaden przepis, sygnatura ani pogląd doktryny nie znajdzie się w piśmie bez pokrycia w bazie; że każde takie powołanie da się prześledzić do źródła; że cytat rozmijający się z treścią orzeczenia zostanie zasygnalizowany; że brak materiału w bazie zostanie ujawniony, nie zatuszowany.

**Nie ma prawa oczekiwać**, że baza rozstrzygnie sprawę, oceni trafność strategii, uzupełni lukę w stanie prawnym domysłem ani że samoczynnie nadąży za nowelizacją. To są kompetencje prawnika i procesu aktualizacji korpusu, nie bazy.

Ta asymetria jest świadoma. Danaco LEX celowo robi **mniej**, niż obiecują narzędzia „generujące prawo" — i celowo robi to **pewniej**. Wartością nie jest objętość odpowiedzi, lecz to, że za każdym jej elementem stoi sprawdzalne źródło.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
