---
name: danaco-lex-wyszukiwanie
description: >-
  Wykład metodyczny wyboru warstwy wyszukiwania Danaco LEX — którą, kiedy i
  dlaczego. Trzy stany wiedzy (numer/fraza dokładna, słowo w innej odmianie,
  opis bez terminologii) mapowane na warstwę dokładną (BM25), morfologiczną
  (trigram, dokłada się sama) i pojęciową (LSA). Opisuje taktykę łączoną — od
  opisu zdarzenia przez lex_pakiet i wiernosc_cytatu do gotowej podstawy
  prawnej — oraz najczęstsze błędy wyszukiwania.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Danaco LEX — metodyka wyszukiwania

Opracowanie metodyczne trzech warstw wyszukiwania bazy prawnej Danaco LEX: **którą warstwą, kiedy i dlaczego**. To nie opis implementacji (ta jest w `ARCHITEKTURA.md`) ani odniesienie narzędzi (`API.md`), lecz **wykład warsztatu** — jak dotrzeć od tego, co prowadzący ma w ręku, do trafnej podstawy prawnej. Czytelnik wynosi stąd umiejętność świadomego wyboru drogi, zamiast „wpisywania frazy i nadziei".

Punkt wyjścia jest zawsze ten sam: **co wiem o szukanym przepisie?** Odpowiedź wyznacza warstwę. Wiem numer — odczyt po kluczu. Wiem słowo, ale w odmianie — morfologia. Wiem sytuację, nie terminologię — warstwa pojęciowa. Te trzy stany poznawcze to trzy różne narzędzia, i mylenie ich jest najczęstszą przyczyną nietrafnych wyników.

---

## 1. Trzy stany wiedzy, trzy warstwy

| Co wiem | Warstwa | Narzędzie | Czego oczekiwać |
|---|---|---|---|
| numer przepisu / dokładną frazę | **dokładna** | `lex_artykul`, `lex_szukaj` | precyzja, odczyt po kluczu, ranking BM25 |
| słowo, ale w innej odmianie | **morfologiczna** | `lex_szukaj` (dokłada się sama) | recall fleksyjny: *oszustwo ↔ oszustwa* |
| sytuację, nie terminologię | **pojęciowa** | `lex_szukaj` (część pojęciowa) | sens mimo odmiennych słów |

Warstwy nie wykluczają się — dopełniają. `lex_szukaj` zwraca jednocześnie wynik tekstowy i pojęciowy, a w obrębie tekstowego morfologia dokłada się automatycznie, gdy dokładna zwróci za mało. Świadomy operator czyta oba wyniki: **zbieżność** warstwy dokładnej i pojęciowej to silny sygnał trafności; **rozbieżność** to wskazówka, że albo fraza jest wieloznaczna, albo trafny przepis kryje się pod innym słownictwem.

---

## 2. Warstwa dokładna — gdy wiem, czego szukam

Najsilniejsza, gdy znamy klucz. Dwa tryby:

**Odczyt po kluczu** — `lex_artykul(akt, numer)`. Bezpośredni, bez rankingu: znamy „art. 286 KK", chcemy jego brzmienie. To pierwszy ruch, ilekroć prowadzący ma już podstawę i potrzebuje aktualnego tekstu — zamiast cytować z pamięci.

**Fraza z rankingiem** — `lex_szukaj(fraza, typ)`. Wyszukiwanie pełnotekstowe z BM25. Ranking jest **ważony pod rolę pola**: w orzeczeniach decyduje teza (waga 6), nie sygnatura; w artykułach — tytuł i oznaczenie jednostki; w komentarzach — treść wywodu. Praktyczny wniosek: szukając orzeczeń, formułuj frazę jak **myśl prawną tezy** („wprowadzenie w błąd co do zamiaru zapłaty"), nie jak hasło katalogowe. Tokenizer ignoruje znaki diakrytyczne, więc „zazalenie" trafia w „zażalenie" — literówka diakrytyczna nie gubi wyniku.

Kiedy wystarcza sama dokładna: gdy znasz terminologię ustawową i szukasz konkretu. Kiedy zawodzi: gdy język tezy odbiega od Twojego słownictwa — wtedy wkracza morfologia i warstwa pojęciowa.

---

## 3. Warstwa morfologiczna — gdy odmiana gubi trafienie

Polszczyzna fleksyjna sprawia, że „oszustwo", „oszustwa", „oszustwem" to dla wyszukiwania dokładnego trzy różne ciągi. Warstwa morfologiczna sprowadza je do wspólnego rdzenia przez stemmer używany **identycznie** przy budowie bazy i przy zapytaniu — więc forma zapytania nie ma znaczenia, liczy się rdzeń.

Działa **automatycznie**: gdy warstwa dokładna zwróci mniej trafień niż limit, `lex_szukaj` dokłada warstwę morfologiczną i oznacza to w prowenancji jako `dokladna+morfo`. Operator nie wywołuje jej osobno — ale powinien **rozpoznać jej ślad**: oznaczenie `dokladna+morfo` mówi, że część wyników przyszła z dopasowania po rdzeniu, więc mogą być luźniej związane z frazą niż trafienia czysto dokładne.

Stemmer jest **konserwatywny** (nie skraca poniżej czterech znaków), bo stoi obok warstwy dokładnej: jego rolą jest **dokładać** trafienia, nie zaostrzać precyzji. Skutek praktyczny: morfologia ratuje recall, gdy szukasz „odpowiedzialności", a teza mówi o „odpowiedzialnym", ale nie zaszkodzi precyzji warstwy dokładnej, która działa równolegle.

---

## 4. Warstwa pojęciowa — gdy umiem opisać, nie umiem nazwać

Najcenniejsza w sytuacji, od której zaczyna się wiele spraw: prowadzący ma **opis zdarzenia**, nie zna jeszcze podstawy prawnej. Wpisuje „działanie w celu osiągnięcia korzyści majątkowej przez wprowadzenie w błąd" — i baza prowadzi go do orzeczeń o art. 286 KK, choć nie padło słowo „oszustwo". To **semantyka latentna (LSA)**: baza nauczyła się sensu z tez orzeczeń, treści komentarzy i linii, więc łączy dokumenty o zbliżonej myśli mimo odmiennego słownictwa.

Jak formułować zapytanie pojęciowe: **opisowo i rzeczowo**, jak relację faktu, a nie jak hasło. Im bliżej językowi tez orzeczeń (zwięzła myśl prawna), tym celniej. Wynik niesie miarę podobieństwa (`_podobienstwo`) — kosinus w przestrzeni latentnej; wyższa wartość to bliższy sens. Warstwa pojęciowa obejmuje cztery typy dokumentów (orzeczenia, komentarze, linie, artykuły), więc tym samym opisem można dotrzeć i do orzeczenia, i do komentarza tłumaczącego pojęcie.

Ograniczenie, o którym trzeba wiedzieć: warstwa pojęciowa **rankinguje sens, nie potwierdza trafności prawnej**. Wysokie podobieństwo wskazuje, gdzie szukać — ale to odczyt brzmienia (`lex_artykul`) i wierność cytatu (`lex_wiernosc_cytatu`) rozstrzygają, czy znaleziony materiał rzeczywiście pasuje.

---

## 5. Pakiet — gdy chcę pełnego obrazu przepisu

Gdy podstawa jest już ustalona, jednym ruchem zbierz wokół niej całą wiedzę: `lex_pakiet(akt, numer)` zwraca naraz brzmienie, orzecznictwo powołujące, komentarze i linie. To **domyślny ruch po ustaleniu podstawy** — bo dopiero zestawienie normy z jej wykładnią pozwala ocenić, jak przepis działa w praktyce, a nie jak brzmi w oderwaniu. Gdy w pakiecie brakuje komentarza, jest to informacja (przepis bez aktywnej doktryny w bazie) — odnotowywana wprost, nie zapełniana domysłem.

---

## 6. Taktyka łączona — typowa ścieżka dotarcia do podstawy

Realne wyszukiwanie rzadko zamyka się w jednej warstwie. Typowa droga od opisu do gotowej podstawy:

1. **opis pojęciowy** zdarzenia → `lex_szukaj` (część pojęciowa) wskazuje kandydatów (orzeczenia, komentarze);
2. z kandydatów odczytaj **powoływane przepisy** → ustal numer artykułu;
3. **odczyt po kluczu** `lex_artykul` → aktualne brzmienie;
4. **pakiet** `lex_pakiet` → komplet: orzecznictwo, komentarze, linie wokół tej podstawy;
5. dla każdego powoływanego orzeczenia **wierność cytatu** `lex_wiernosc_cytatu` → odsiej cytaty naciągane;
6. przy wyższym rygorze dołóż **linie orzecznicze** i **komentarze** do progu pokrycia.

Tak przebiega droga od potocznego opisu („ktoś wziął zaliczkę i zniknął") do dowodliwej, zaudytowanej podstawy prawnej z kompletem wykładni — z prowenancją na każdym kroku.

---

## 7. Najczęstsze błędy wyszukiwania i jak ich uniknąć

- **Hasło zamiast myśli.** W orzeczeniach ranking premiuje tezę — formułuj frazę jak zwięzłą myśl prawną, nie jak słowo-klucz.
- **Cytat z pamięci zamiast odczytu.** Znajomość numeru nie zwalnia z `lex_artykul`: brzmienie mogło się zmienić, a bez wywołania nie ma prowenancji (bramka 3 zablokuje cytat).
- **Zaufanie samej warstwie pojęciowej.** Wysokie podobieństwo wskazuje kierunek, nie potwierdza trafności — domknij odczytem brzmienia i wiernością cytatu.
- **Pominięcie pakietu.** Sam tekst przepisu bez orzecznictwa i doktryny to obraz niepełny; po ustaleniu podstawy sięgaj po `lex_pakiet`.
- **Ignorowanie braku.** Pusty wynik komentarza to informacja, nie awaria — odnotuj brak wprost, nie zapełniaj domysłem.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
